const { In } = require('typeorm');
const { repo } = require('../lib/data-source');
const { validarSvgDiseno, resumirVistas } = require('../lib/svgPlantilla');

// Diseños VISUALES de gabinetes administrados desde el panel (tabla disenogabinete).
// No son los diseños personales que guardan los clientes (disenoguardado) ni
// duplican datos comerciales del CRUD de Productos: solo guardan nombre,
// descripción, plantilla SVG, tamaños compatibles y estado.

const MAX_NOMBRE = 120;
const MAX_DESCRIPCION = 2000;
const MAX_NOMBRE_ARCHIVO = 255;

const codigoDeError = (error) => error.code || error.driverError?.code;
const esDuplicado = (error) => codigoDeError(error) === 'ER_DUP_ENTRY';

const normalizarCodigo = (valor) =>
  typeof valor === 'string' ? valor.trim().toUpperCase() : '';

// Arma el mensaje de error cuando el SVG no cumple la plantilla.
function errorDeSvg(errores) {
  return {
    error: `El archivo SVG no cumple la plantilla de GraffiArt. ${errores.join(' ')}`,
    detalles: errores,
  };
}

// Valida y normaliza los datos recibidos. Con esCreacion = true el SVG es obligatorio;
// al editar, si no se envía un SVG nuevo se conserva el que ya está guardado.
function validarCampos(body, esCreacion) {
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  if (!nombre) return { error: 'El nombre es obligatorio.' };
  if (nombre.length > MAX_NOMBRE) {
    return { error: `El nombre no puede superar los ${MAX_NOMBRE} caracteres.` };
  }

  const descripcion =
    typeof body.descripcion === 'string' ? body.descripcion.trim() : '';
  if (descripcion.length > MAX_DESCRIPCION) {
    return {
      error: `La descripción no puede superar los ${MAX_DESCRIPCION} caracteres.`,
    };
  }

  if (body.activo !== undefined && typeof body.activo !== 'boolean') {
    return { error: 'El estado no es válido.' };
  }

  if (!Array.isArray(body.tamanos)) {
    return { error: 'Seleccioná al menos un tamaño compatible.' };
  }
  const tamanos = [...new Set(body.tamanos.map(normalizarCodigo).filter(Boolean))];
  if (tamanos.length === 0) {
    return { error: 'Seleccioná al menos un tamaño compatible.' };
  }

  const data = { nombre, descripcion: descripcion || null, tamanos };
  if (body.activo !== undefined) data.activo = body.activo;

  const enviaSvg = typeof body.svg === 'string' && body.svg.trim() !== '';
  if (!enviaSvg) {
    if (esCreacion) return { error: 'Cargá el archivo SVG del diseño.' };
    return { data };
  }

  const resultado = validarSvgDiseno(body.svg);
  if (!resultado.valido) return errorDeSvg(resultado.errores);

  data.svg = body.svg;
  data.svgNombreArchivo =
    typeof body.svgNombreArchivo === 'string' && body.svgNombreArchivo.trim()
      ? body.svgNombreArchivo.trim().slice(0, MAX_NOMBRE_ARCHIVO)
      : null;

  return { data };
}

// Compara en memoria (sin distinguir mayúsculas): la tabla es chica.
async function existeNombre(nombre, idActual = null) {
  const disenos = await repo('disenogabinete').find({ select: { id: true, nombre: true } });
  return disenos.some(
    (d) => d.id !== idActual && d.nombre.trim().toLowerCase() === nombre.toLowerCase(),
  );
}

// Busca los tamaños pedidos. Un tamaño inactivo solo se puede conservar si el
// diseño ya lo tenía; no se pueden agregar tamaños inactivos nuevos.
async function resolverTamanos(codigos, yaAsignados = []) {
  const encontrados = await repo('tamanoconfigurador').find({
    where: { codigo: In(codigos) },
  });

  const faltantes = codigos.filter((c) => !encontrados.some((t) => t.codigo === c));
  if (faltantes.length) {
    return { error: `Estos tamaños no existen: ${faltantes.join(', ')}.` };
  }

  const inactivosNuevos = encontrados.filter(
    (t) => !t.activo && !yaAsignados.includes(t.codigo),
  );
  if (inactivosNuevos.length) {
    return {
      error: `No se pueden asignar tamaños inactivos: ${inactivosNuevos
        .map((t) => t.nombre)
        .join(', ')}.`,
    };
  }

  return { tamanos: encontrados };
}

// Da forma a la respuesta. El SVG completo solo se incluye en el detalle.
function formatear(diseno, { incluirSvg = false } = {}) {
  const validacion = diseno.svg ? validarSvgDiseno(diseno.svg) : null;

  const respuesta = {
    id: diseno.id,
    nombre: diseno.nombre,
    descripcion: diseno.descripcion ?? '',
    svgNombreArchivo: diseno.svgNombreArchivo ?? null,
    tieneSvg: Boolean(diseno.svg),
    activo: diseno.activo,
    createdAt: diseno.createdAt,
    updatedAt: diseno.updatedAt,
    tamanos: [...(diseno.tamanos ?? [])]
      .sort((a, b) => a.codigo.localeCompare(b.codigo))
      .map(({ codigo, nombre, activo }) => ({ codigo, nombre, activo })),
    resumen: validacion?.valido ? resumirVistas(validacion.vistas) : null,
  };

  if (incluirSvg) respuesta.svg = diseno.svg ?? '';
  return respuesta;
}

async function cargarDiseno(id) {
  return repo('disenogabinete').findOne({
    where: { id },
    relations: { tamanos: true },
  });
}

// Lista TODOS los diseños (activos e inactivos) para el panel de administración.
async function listarDisenosGabinete(req, res) {
  try {
    const disenos = await repo('disenogabinete').find({
      relations: { tamanos: true },
      order: { nombre: 'ASC' },
    });
    return res.json(disenos.map((d) => formatear(d)));
  } catch (error) {
    console.error('Error al listar diseños de gabinete:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los diseños.' });
  }
}

// Detalle de un diseño, con el SVG completo (para editar y previsualizar).
async function obtenerDisenoGabinete(req, res) {
  try {
    const diseno = await cargarDiseno(req.params.id);
    if (!diseno) return res.status(404).json({ error: 'Diseño no encontrado.' });
    return res.json(formatear(diseno, { incluirSvg: true }));
  } catch (error) {
    console.error('Error al obtener diseño de gabinete:', error);
    return res.status(500).json({ error: 'No se pudo obtener el diseño.' });
  }
}

async function crearDisenoGabinete(req, res) {
  const { data, error, detalles } = validarCampos(req.body || {}, true);
  if (error) return res.status(400).json({ error, ...(detalles && { detalles }) });

  try {
    if (await existeNombre(data.nombre)) {
      return res.status(409).json({ error: 'Ya existe un diseño con ese nombre.' });
    }

    const { tamanos, error: errorTamanos } = await resolverTamanos(data.tamanos);
    if (errorTamanos) return res.status(400).json({ error: errorTamanos });

    const creado = await repo('disenogabinete').save(
      repo('disenogabinete').create({
        ...data,
        tamanos,
        activo: data.activo ?? true,
      }),
    );

    return res
      .status(201)
      .json(formatear(await cargarDiseno(creado.id), { incluirSvg: true }));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({ error: 'Ya existe un diseño con ese nombre.' });
    }
    console.error('Error al crear diseño de gabinete:', err);
    return res.status(500).json({ error: 'No se pudo crear el diseño.' });
  }
}

async function editarDisenoGabinete(req, res) {
  const { id } = req.params;
  const { data, error, detalles } = validarCampos(req.body || {}, false);
  if (error) return res.status(400).json({ error, ...(detalles && { detalles }) });

  try {
    const existente = await cargarDiseno(id);
    if (!existente) return res.status(404).json({ error: 'Diseño no encontrado.' });

    if (await existeNombre(data.nombre, id)) {
      return res.status(409).json({ error: 'Ya existe un diseño con ese nombre.' });
    }

    const { tamanos, error: errorTamanos } = await resolverTamanos(
      data.tamanos,
      existente.tamanos.map((t) => t.codigo),
    );
    if (errorTamanos) return res.status(400).json({ error: errorTamanos });

    existente.nombre = data.nombre;
    existente.descripcion = data.descripcion;
    existente.tamanos = tamanos;
    if (data.activo !== undefined) {
      if (data.activo && !(data.svg || existente.svg)) {
        return res
          .status(409)
          .json({ error: 'Cargá un archivo SVG antes de activar el diseño.' });
      }
      existente.activo = data.activo;
    }
    if (data.svg !== undefined) {
      existente.svg = data.svg;
      existente.svgNombreArchivo = data.svgNombreArchivo;
    }

    await repo('disenogabinete').save(existente);

    return res.json(formatear(await cargarDiseno(id), { incluirSvg: true }));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({ error: 'Ya existe un diseño con ese nombre.' });
    }
    console.error('Error al editar diseño de gabinete:', err);
    return res.status(500).json({ error: 'No se pudo actualizar el diseño.' });
  }
}

// Activa o desactiva un diseño. No se elimina: los pedidos y diseños guardados
// que ya lo usan conservan su referencia.
async function cambiarEstadoDisenoGabinete(req, res) {
  const { id } = req.params;
  const { activo } = req.body || {};

  if (typeof activo !== 'boolean') {
    return res.status(400).json({ error: 'El estado no es válido.' });
  }

  try {
    const existente = await cargarDiseno(id);
    if (!existente) return res.status(404).json({ error: 'Diseño no encontrado.' });

    if (activo && !existente.svg) {
      return res
        .status(409)
        .json({ error: 'Cargá un archivo SVG antes de activar el diseño.' });
    }

    await repo('disenogabinete').update({ id }, { activo });
    return res.json(formatear(await cargarDiseno(id)));
  } catch (err) {
    console.error('Error al cambiar el estado del diseño:', err);
    return res.status(500).json({ error: 'No se pudo cambiar el estado del diseño.' });
  }
}

module.exports = {
  listarDisenosGabinete,
  obtenerDisenoGabinete,
  crearDisenoGabinete,
  editarDisenoGabinete,
  cambiarEstadoDisenoGabinete,
};