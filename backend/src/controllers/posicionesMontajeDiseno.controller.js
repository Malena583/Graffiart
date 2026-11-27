const { repo } = require('../lib/data-source');
const { validarSvgDiseno } = require('../lib/svgPlantilla');

const MAX_NOMBRE = 100;
const MAX_SLOT_ID = 100;
const MAX_DIMENSION_CM = 99999.9;

const codigoDeError = (error) => error.code || error.driverError?.code;
const esDuplicado = (error) => codigoDeError(error) === 'ER_DUP_ENTRY';

function validarCampos(body, esCreacion) {
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  if (!nombre) return { error: 'El nombre es obligatorio.' };
  if (nombre.length > MAX_NOMBRE) {
    return { error: `El nombre no puede superar los ${MAX_NOMBRE} caracteres.` };
  }

  const slotSvgId =
    typeof body.slotSvgId === 'string' ? body.slotSvgId.trim() : '';
  if (!slotSvgId) return { error: 'Seleccioná un slot del SVG.' };
  if (slotSvgId.length > MAX_SLOT_ID) {
    return {
      error: `El slot del SVG no puede superar los ${MAX_SLOT_ID} caracteres.`,
    };
  }

  const categoriaAccesorioId =
    typeof body.categoriaAccesorioId === 'string'
      ? body.categoriaAccesorioId.trim() || null
      : body.categoriaAccesorioId == null
        ? null
        : '';
  const categoriaComponenteId =
    typeof body.categoriaComponenteId === 'string'
      ? body.categoriaComponenteId.trim() || null
      : body.categoriaComponenteId == null
        ? null
        : '';

  if (Boolean(categoriaAccesorioId) === Boolean(categoriaComponenteId)) {
    return {
      error: 'Seleccioná una categoría de accesorio o una de componente, pero no ambas.',
    };
  }
  if (
    (categoriaAccesorioId !== null && !categoriaAccesorioId) ||
    (categoriaComponenteId !== null && !categoriaComponenteId)
  ) {
    return { error: 'La categoría seleccionada no es válida.' };
  }

  const data = {
    nombre,
    slotSvgId,
    categoriaAccesorioId,
    categoriaComponenteId,
  };

  for (const campo of ['anchoMaxCm', 'altoMaxCm', 'profundidadMaxCm']) {
    if (body[campo] === undefined && !esCreacion) continue;
    const valor = body[campo];
    if (
      valor === null ||
      (typeof valor === 'string' && valor.trim() === '') ||
      (valor === undefined && esCreacion)
    ) {
      data[campo] = null;
      continue;
    }
    if (
      typeof valor === 'boolean' ||
      (typeof valor !== 'number' && typeof valor !== 'string')
    ) {
      return { error: `El campo ${campo} debe ser un número mayor o igual a 0.` };
    }

    const medida = Number(valor);
    const decimas = medida * 10;
    if (
      !Number.isFinite(medida) ||
      medida < 0 ||
      medida > MAX_DIMENSION_CM ||
      Math.abs(decimas - Math.round(decimas)) > 1e-8
    ) {
      return {
        error: `El campo ${campo} debe ser un número entre 0 y ${MAX_DIMENSION_CM} con un decimal como máximo.`,
      };
    }
    data[campo] = Math.round(decimas) / 10;
  }

  if (body.cantidadMax !== undefined) {
    const cantidad =
      typeof body.cantidadMax === 'number' ||
      typeof body.cantidadMax === 'string'
        ? Number(body.cantidadMax)
        : NaN;
    if (!Number.isInteger(cantidad) || cantidad < 1) {
      return { error: 'La cantidad máxima debe ser un número entero mayor o igual a 1.' };
    }
    data.cantidadMax = cantidad;
  } else if (esCreacion) {
    data.cantidadMax = 1;
  }

  if (body.activo !== undefined) {
    if (typeof body.activo !== 'boolean') {
      return { error: 'El estado no es válido.' };
    }
    data.activo = body.activo;
  } else if (esCreacion) {
    data.activo = true;
  }

  return { data };
}

async function cargarDiseno(disenoId) {
  return repo('disenogabinete').findOne({ where: { id: disenoId } });
}

function extraerSlots(svg) {
  const resultado = validarSvgDiseno(svg);
  if (!resultado.valido) {
    return {
      error: 'El SVG del diseño no se puede usar porque no cumple la plantilla.',
    };
  }

  const slots = Object.values(resultado.vistas)
    .flatMap((vista) => vista.slots.map((slot) => slot.id))
    .sort((a, b) => a.localeCompare(b));
  return { slots };
}

async function categoriaActiva(nombreRepositorio, id) {
  const categoria = await repo(nombreRepositorio).findOneBy({ id });
  return Boolean(categoria?.activo);
}

async function validarCategorias(data) {
  if (
    data.categoriaAccesorioId &&
    !(await categoriaActiva('CategoriaAccesorio', data.categoriaAccesorioId))
  ) {
    return 'La categoría de accesorio no existe o está inactiva.';
  }
  if (
    data.categoriaComponenteId &&
    !(await categoriaActiva('CategoriaComponente', data.categoriaComponenteId))
  ) {
    return 'La categoría de componente no existe o está inactiva.';
  }
  return null;
}

async function validarSlot(diseno, slotSvgId) {
  const { slots, error } = extraerSlots(diseno.svg);
  if (error) return error;
  if (!slots.includes(slotSvgId)) {
    return 'El slot seleccionado no existe en el SVG de este diseño.';
  }
  return null;
}

function relacionCategorias() {
  return { categoriaAccesorio: true, categoriaComponente: true };
}

async function cargarUbicacion(disenoId, id) {
  return repo('PosicionMontajeDiseno').findOne({
    where: { id, disenoId },
    relations: relacionCategorias(),
  });
}

async function slotYaAsignado(disenoId, slotSvgId, idActual = null) {
  const ubicaciones = await repo('PosicionMontajeDiseno').find({
    where: { disenoId },
    select: { id: true, slotSvgId: true },
  });
  return ubicaciones.some(
    (ubicacion) =>
      ubicacion.slotSvgId === slotSvgId && ubicacion.id !== idActual,
  );
}

async function listarUbicaciones(req, res) {
  const { disenoId } = req.params;
  try {
    const diseno = await cargarDiseno(disenoId);
    if (!diseno) return res.status(404).json({ error: 'Diseño no encontrado.' });

    const where = { disenoId };
    if (req.query.incluirInactivas !== 'true') where.activo = true;
    const ubicaciones = await repo('PosicionMontajeDiseno').find({
      where,
      relations: relacionCategorias(),
      order: { nombre: 'ASC' },
    });
    return res.json(ubicaciones);
  } catch (error) {
    console.error('Error al listar ubicaciones del diseño:', error);
    return res.status(500).json({ error: 'No se pudieron obtener las ubicaciones.' });
  }
}

async function listarSlotsSvg(req, res) {
  try {
    const diseno = await cargarDiseno(req.params.disenoId);
    if (!diseno) return res.status(404).json({ error: 'Diseño no encontrado.' });
    if (!diseno.svg) {
      return res.status(409).json({ error: 'El diseño no tiene un SVG cargado.' });
    }

    const { slots, error } = extraerSlots(diseno.svg);
    if (error) return res.status(409).json({ error });
    return res.json({ slots });
  } catch (error) {
    console.error('Error al obtener los slots del diseño:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los slots del SVG.' });
  }
}

async function crearUbicacion(req, res) {
  const { data, error } = validarCampos(req.body || {}, true);
  if (error) return res.status(400).json({ error });

  const { disenoId } = req.params;
  try {
    const diseno = await cargarDiseno(disenoId);
    if (!diseno) return res.status(404).json({ error: 'Diseño no encontrado.' });

    const errorSlot = await validarSlot(diseno, data.slotSvgId);
    if (errorSlot) return res.status(400).json({ error: errorSlot });

    const errorCategoria = await validarCategorias(data);
    if (errorCategoria) return res.status(400).json({ error: errorCategoria });

    if (await slotYaAsignado(disenoId, data.slotSvgId)) {
      return res.status(409).json({
        error: 'Ese slot ya tiene una ubicación asignada en este diseño.',
      });
    }

    const ubicacionRepo = repo('PosicionMontajeDiseno');
    const creada = await ubicacionRepo.save(
      ubicacionRepo.create({ ...data, disenoId }),
    );
    return res
      .status(201)
      .json(await cargarUbicacion(disenoId, creada.id));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({
        error: 'Ese slot ya tiene una ubicación asignada en este diseño.',
      });
    }
    console.error('Error al crear ubicación de montaje:', err);
    return res.status(500).json({ error: 'No se pudo crear la ubicación.' });
  }
}

async function editarUbicacion(req, res) {
  const { disenoId, id } = req.params;
  const { data, error } = validarCampos(req.body || {}, false);
  if (error) return res.status(400).json({ error });

  try {
    const existente = await repo('PosicionMontajeDiseno').findOne({
      where: { id, disenoId },
    });
    if (!existente) {
      return res.status(404).json({ error: 'Ubicación no encontrada.' });
    }

    const diseno = await cargarDiseno(disenoId);
    if (!diseno) return res.status(404).json({ error: 'Diseño no encontrado.' });

    const errorSlot = await validarSlot(diseno, data.slotSvgId);
    if (errorSlot) return res.status(400).json({ error: errorSlot });

    const errorCategoria = await validarCategorias(data);
    if (errorCategoria) return res.status(400).json({ error: errorCategoria });

    if (await slotYaAsignado(disenoId, data.slotSvgId, id)) {
      return res.status(409).json({
        error: 'Ese slot ya tiene una ubicación asignada en este diseño.',
      });
    }

    Object.assign(existente, data);
    await repo('PosicionMontajeDiseno').save(existente);
    return res.json(await cargarUbicacion(disenoId, id));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({
        error: 'Ese slot ya tiene una ubicación asignada en este diseño.',
      });
    }
    console.error('Error al editar ubicación de montaje:', err);
    return res.status(500).json({ error: 'No se pudo actualizar la ubicación.' });
  }
}

async function desactivarUbicacion(req, res) {
  const { disenoId, id } = req.params;
  try {
    const ubicacion = await repo('PosicionMontajeDiseno').findOne({
      where: { id, disenoId },
    });
    if (!ubicacion) {
      return res.status(404).json({ error: 'Ubicación no encontrada.' });
    }

    await repo('PosicionMontajeDiseno').update({ id, disenoId }, { activo: false });
    return res.json(await cargarUbicacion(disenoId, id));
  } catch (error) {
    console.error('Error al desactivar ubicación de montaje:', error);
    return res.status(500).json({ error: 'No se pudo desactivar la ubicación.' });
  }
}

module.exports = {
  listarUbicaciones,
  listarSlotsSvg,
  crearUbicacion,
  editarUbicacion,
  desactivarUbicacion,
};
