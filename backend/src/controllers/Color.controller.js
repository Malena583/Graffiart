const { repo } = require('../lib/data-source');
const catalogoPantone = require('../data/graffiart-pantone-solid-coated.json');
const {
  normalizarCodigoPantone,
  esCodigoPantoneSolidCoated,
} = require('../lib/pantone');
 
// Colores de PERSONALIZACIÓN del configurador (tabla colorconfigurador).
// No se mezclan con los atributos de color de los productos del catálogo.
 
const MAX_NOMBRE = 50;
 
const codigoDeError = (error) => error.code || error.driverError?.code;
const esDuplicado = (error) => codigoDeError(error) === 'ER_DUP_ENTRY';
 
// Valida nombre, código Pantone Solid Coated y estado.
function validarCampos(body) {
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  if (!nombre) return { error: 'El nombre es obligatorio.' };
  if (nombre.length > MAX_NOMBRE) {
    return { error: `El nombre no puede superar los ${MAX_NOMBRE} caracteres.` };
  }
 
  if (
    body.codigoPantone !== undefined &&
    body.codigoPantone !== null &&
    typeof body.codigoPantone !== 'string'
  ) {
    return { error: 'El código Pantone no es válido.' };
  }

  const codigoPantone = normalizarCodigoPantone(body.codigoPantone);
  if (codigoPantone && !esCodigoPantoneSolidCoated(codigoPantone)) {
    return {
      error: 'Usá el formato Pantone Solid Coated, por ejemplo 185 C.',
    };
  }
 
  let activo = codigoPantone ? true : false;
  if (body.activo !== undefined) {
    if (typeof body.activo !== 'boolean') {
      return { error: 'El estado no es válido.' };
    }
    activo = body.activo;
  }
 
  if (activo && !codigoPantone) {
    return { error: 'Asigná un código Pantone Solid Coated válido antes de activar el color.' };
  }

  return {
    data: {
      nombre,
      codigoPantone: codigoPantone || null,
      activo: Boolean(codigoPantone) && activo,
    },
  };
}
 
// Busca otro color con el mismo nombre o código Pantone.
// La tabla es chica, así que se compara en memoria (sin distinguir mayúsculas).
async function buscarDuplicado({ nombre, codigoPantone }, idActual = null) {
  const colores = await repo('colorconfigurador').find();
  const otros = colores.filter((color) => color.id !== idActual);
 
  if (otros.some((c) => c.nombre.trim().toLowerCase() === nombre.toLowerCase())) {
    return 'Ya existe un color con ese nombre.';
  }
  if (
    codigoPantone &&
    otros.some(
      (c) =>
        c.codigoPantone &&
        normalizarCodigoPantone(c.codigoPantone) === codigoPantone,
    )
  ) {
    return 'Ya existe un color con ese código Pantone.';
  }
  return null;
}
 
// Lista TODOS los colores (activos e inactivos) para el panel de administración.
async function listarColores(req, res) {
  try {
    const colores = await repo('colorconfigurador').find({
      order: { nombre: 'ASC' },
    });
    return res.json(colores);
  } catch (error) {
    console.error('Error al listar colores:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los colores.' });
  }
}

function listarCatalogoPantone(req, res) {
  return res.json(catalogoPantone);
}
 
// Lista SOLO los colores activos para el configurador público.
async function listarColoresConfigurador(req, res) {
  try {
    const colores = await repo('colorconfigurador').find({
      where: { activo: true },
      order: { nombre: 'ASC' },
    });
    return res.json(
      colores
        .filter(
          (color) =>
            color.codigoPantone &&
            esCodigoPantoneSolidCoated(color.codigoPantone),
        )
        .map(({ id, nombre, codigoPantone, activo }) => ({
          id,
          nombre,
          codigoPantone,
          activo,
        })),
    );
  } catch (error) {
    console.error('Error al obtener los colores del configurador:', error);
    return res.status(500).json({
      error: 'No se pudieron obtener los colores del configurador.',
    });
  }
}
 
async function crearColor(req, res) {
  const { data, error } = validarCampos(req.body || {});
  if (error) return res.status(400).json({ error });
 
  try {
    const duplicado = await buscarDuplicado(data);
    if (duplicado) return res.status(409).json({ error: duplicado });
 
    const color = await repo('colorconfigurador').save(
      repo('colorconfigurador').create(data),
    );
    return res.status(201).json(color);
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({
        error: 'Ya existe un color con ese nombre o código Pantone.',
      });
    }
    console.error('Error al crear color:', err);
    return res.status(500).json({ error: 'No se pudo crear el color.' });
  }
}
 
async function editarColor(req, res) {
  const { id } = req.params;
  const { data, error } = validarCampos(req.body || {});
  if (error) return res.status(400).json({ error });
 
  try {
    const existente = await repo('colorconfigurador').findOneBy({ id });
    if (!existente) return res.status(404).json({ error: 'Color no encontrado.' });
 
    const duplicado = await buscarDuplicado(data, id);
    if (duplicado) return res.status(409).json({ error: duplicado });
 
    await repo('colorconfigurador').update({ id }, data);
    return res.json(await repo('colorconfigurador').findOneBy({ id }));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({
        error: 'Ya existe un color con ese nombre o código Pantone.',
      });
    }
    console.error('Error al editar color:', err);
    return res.status(500).json({ error: 'No se pudo actualizar el color.' });
  }
}
 
// Activa o desactiva un color. Nunca se elimina: los diseños y pedidos
// que ya lo usan conservan su referencia.
async function cambiarEstadoColor(req, res) {
  const { id } = req.params;
  const { activo } = req.body || {};
 
  if (typeof activo !== 'boolean') {
    return res.status(400).json({ error: 'El estado no es válido.' });
  }
 
  try {
    const existente = await repo('colorconfigurador').findOneBy({ id });
    if (!existente) return res.status(404).json({ error: 'Color no encontrado.' });
    if (activo && !esCodigoPantoneSolidCoated(existente.codigoPantone)) {
      return res.status(409).json({
        error: 'Asigná un código Pantone Solid Coated válido antes de activar el color.',
      });
    }
 
    await repo('colorconfigurador').update({ id }, { activo });
    return res.json(await repo('colorconfigurador').findOneBy({ id }));
  } catch (err) {
    console.error('Error al cambiar el estado del color:', err);
    return res.status(500).json({ error: 'No se pudo cambiar el estado del color.' });
  }
}
 
module.exports = {
  listarColores,
  listarCatalogoPantone,
  listarColoresConfigurador,
  crearColor,
  editarColor,
  cambiarEstadoColor,
};