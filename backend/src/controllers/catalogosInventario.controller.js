const { AppDataSource, repo } = require('../lib/data-source');
const { registrarEventosInventario } = require('../lib/notificacionInventario');

const MAX_NOMBRE_CATEGORIA = 100;
const MAX_NOMBRE_ARTICULO = 150;
const MAX_DESCRIPCION = 2000;
const MAX_MARCA_MODELO = 150;
const MAX_PRECIO = 99999999.99;
const MAX_STOCK = 2147483647;
const MAX_DIMENSION_CM = 99999.9;
const CAMPOS_DIMENSION_CM = ['anchoCm', 'altoCm', 'profundidadCm'];

const esDuplicado = (error) =>
  (error.code || error.driverError?.code) === 'ER_DUP_ENTRY';

const vacio = (valor) =>
  valor === undefined ||
  valor === null ||
  (typeof valor === 'string' && valor.trim() === '');

function errorHttp(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function descripcionValida(valor) {
  if (valor === null) return { data: null };
  if (typeof valor !== 'string') return { error: 'La descripción no es válida.' };

  const descripcion = valor.trim();
  if (descripcion.length > MAX_DESCRIPCION) {
    return {
      error: `La descripción no puede superar los ${MAX_DESCRIPCION} caracteres.`,
    };
  }
  return { data: descripcion || null };
}

function validarCamposCategoria(body, { creacion }) {
  const data = {};

  if (creacion || body.nombre !== undefined) {
    const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
    if (!nombre) return { error: 'El nombre de la categoría es obligatorio.' };
    if (nombre.length > MAX_NOMBRE_CATEGORIA) {
      return {
        error: `El nombre de la categoría no puede superar los ${MAX_NOMBRE_CATEGORIA} caracteres.`,
      };
    }
    data.nombre = nombre;
  }

  if (creacion || body.descripcion !== undefined) {
    const descripcion = descripcionValida(
      creacion && body.descripcion === undefined ? null : body.descripcion,
    );
    if (descripcion.error) return descripcion;
    data.descripcion = descripcion.data;
  }

  return { data };
}

function crearControladorCategoria({ repositorio, etiqueta }) {
  async function listar(req, res) {
    try {
      const categorias = await repo(repositorio).find({
        order: { nombre: 'ASC' },
      });
      return res.json(categorias);
    } catch (error) {
      console.error(`Error al listar categorías de ${etiqueta}:`, error);
      return res.status(500).json({
        error: `No se pudieron obtener las categorías de ${etiqueta}.`,
      });
    }
  }

  async function obtener(req, res) {
    try {
      const categoria = await repo(repositorio).findOneBy({ id: req.params.id });
      if (!categoria) {
        return res.status(404).json({ error: 'Categoría no encontrada.' });
      }
      return res.json(categoria);
    } catch (error) {
      console.error(`Error al obtener categoría de ${etiqueta}:`, error);
      return res.status(500).json({
        error: `No se pudo obtener la categoría de ${etiqueta}.`,
      });
    }
  }

  async function crear(req, res) {
    const { data, error } = validarCamposCategoria(req.body || {}, {
      creacion: true,
    });
    if (error) return res.status(400).json({ error });

    try {
      const categoriaRepo = repo(repositorio);
      const categoria = await categoriaRepo.save(
        categoriaRepo.create({ ...data, activo: true }),
      );
      return res.status(201).json(categoria);
    } catch (err) {
      if (esDuplicado(err)) {
        return res.status(409).json({
          error: `Ya existe una categoría de ${etiqueta} con ese nombre.`,
        });
      }
      console.error(`Error al crear categoría de ${etiqueta}:`, err);
      return res.status(500).json({
        error: `No se pudo crear la categoría de ${etiqueta}.`,
      });
    }
  }

  async function editar(req, res) {
    const { data, error } = validarCamposCategoria(req.body || {}, {
      creacion: false,
    });
    if (error) return res.status(400).json({ error });

    try {
      const categoriaRepo = repo(repositorio);
      const categoria = await categoriaRepo.findOneBy({ id: req.params.id });
      if (!categoria) {
        return res.status(404).json({ error: 'Categoría no encontrada.' });
      }

      if (Object.keys(data).length > 0) {
        await categoriaRepo.update({ id: categoria.id }, data);
      }
      return res.json(await categoriaRepo.findOneBy({ id: categoria.id }));
    } catch (err) {
      if (esDuplicado(err)) {
        return res.status(409).json({
          error: `Ya existe una categoría de ${etiqueta} con ese nombre.`,
        });
      }
      console.error(`Error al editar categoría de ${etiqueta}:`, err);
      return res.status(500).json({
        error: `No se pudo actualizar la categoría de ${etiqueta}.`,
      });
    }
  }

  async function cambiarEstado(req, res) {
    const { activo } = req.body || {};
    if (typeof activo !== 'boolean') {
      return res.status(400).json({ error: 'El estado no es válido.' });
    }

    try {
      const categoriaRepo = repo(repositorio);
      const categoria = await categoriaRepo.findOneBy({ id: req.params.id });
      if (!categoria) {
        return res.status(404).json({ error: 'Categoría no encontrada.' });
      }

      await categoriaRepo.update({ id: categoria.id }, { activo });
      return res.json(await categoriaRepo.findOneBy({ id: categoria.id }));
    } catch (error) {
      console.error(`Error al cambiar estado de categoría de ${etiqueta}:`, error);
      return res.status(500).json({
        error: `No se pudo cambiar el estado de la categoría de ${etiqueta}.`,
      });
    }
  }

  return { listar, obtener, crear, editar, cambiarEstado };
}

function importeValido(valor, etiqueta) {
  if (
    vacio(valor) ||
    typeof valor === 'boolean' ||
    (typeof valor !== 'number' && typeof valor !== 'string')
  ) {
    return { error: `El ${etiqueta} debe ser un número mayor o igual a 0.` };
  }

  const importe = Number(valor);
  if (!Number.isFinite(importe) || importe < 0 || importe > MAX_PRECIO) {
    return { error: `El ${etiqueta} debe ser un número mayor o igual a 0.` };
  }
  return { data: Math.round(importe * 100) / 100 };
}

function enteroNoNegativo(valor) {
  if (vacio(valor) || typeof valor === 'boolean') return null;
  const numero = Number(valor);
  return Number.isInteger(numero) && numero >= 0 && numero <= MAX_STOCK
    ? numero
    : null;
}

function textoOpcional(valor, etiqueta, maximo) {
  if (valor === null) return { data: null };
  if (typeof valor !== 'string') {
    return { error: `El campo ${etiqueta} no es válido.` };
  }

  const texto = valor.trim();
  if (texto.length > maximo) {
    return { error: `El campo ${etiqueta} no puede superar los ${maximo} caracteres.` };
  }
  return { data: texto || null };
}

function dimensionCmValida(valor, campo) {
  if (valor === null || (typeof valor === 'string' && valor.trim() === '')) {
    return { data: null };
  }
  if (
    typeof valor === 'boolean' ||
    (typeof valor !== 'number' && typeof valor !== 'string')
  ) {
    return { error: `El campo ${campo} debe ser un número mayor o igual a 0.` };
  }

  const dimension = Number(valor);
  const decimas = dimension * 10;
  if (
    !Number.isFinite(dimension) ||
    dimension < 0 ||
    dimension > MAX_DIMENSION_CM ||
    Math.abs(decimas - Math.round(decimas)) > 1e-8
  ) {
    return {
      error: `El campo ${campo} debe ser un número mayor o igual a 0 con un decimal como máximo.`,
    };
  }
  return { data: Math.round(decimas) / 10 };
}

function serializarDimensionesCm(articulo, conDimensiones) {
  if (!conDimensiones || !articulo) return articulo;

  const resultado = { ...articulo };
  for (const campo of CAMPOS_DIMENSION_CM) {
    if (resultado[campo] != null) {
      resultado[campo] = Number(resultado[campo]);
    }
  }
  return resultado;
}

function validarCamposArticulo(body, { creacion, esComponente, conDimensiones }) {
  const data = {};

  if (creacion || body.nombre !== undefined) {
    const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
    if (!nombre) return { error: 'El nombre es obligatorio.' };
    if (nombre.length > MAX_NOMBRE_ARTICULO) {
      return {
        error: `El nombre no puede superar los ${MAX_NOMBRE_ARTICULO} caracteres.`,
      };
    }
    data.nombre = nombre;
  }

  if (creacion || body.categoriaId !== undefined) {
    const categoriaId =
      typeof body.categoriaId === 'string' ? body.categoriaId.trim() : '';
    if (!categoriaId || categoriaId.length > 191) {
      return { error: 'Seleccioná una categoría válida.' };
    }
    data.categoriaId = categoriaId;
  }

  for (const [campo, etiqueta] of [
    ['costoUnitario', 'costo unitario'],
    ['precioVenta', 'precio de venta'],
  ]) {
    if (creacion || body[campo] !== undefined) {
      const importe = importeValido(body[campo], etiqueta);
      if (importe.error) return importe;
      data[campo] = importe.data;
    }
  }

  if (body.stockMinimo !== undefined || creacion) {
    const minimo = vacio(body.stockMinimo)
      ? 0
      : enteroNoNegativo(body.stockMinimo);
    if (minimo === null) {
      return { error: 'El stock mínimo debe ser un entero mayor o igual a 0.' };
    }
    data.stockMinimo = minimo;
  }

  if (body.descripcion !== undefined) {
    const descripcion = descripcionValida(body.descripcion);
    if (descripcion.error) return descripcion;
    data.descripcion = descripcion.data;
  }

  if (body.activo !== undefined) {
    if (typeof body.activo !== 'boolean') {
      return { error: 'El estado no es válido.' };
    }
    data.activo = body.activo;
  }

  if (conDimensiones) {
    for (const campo of ['anchoCm', 'altoCm', 'profundidadCm']) {
      if (body[campo] !== undefined) {
        const dimension = dimensionCmValida(body[campo], campo);
        if (dimension.error) return dimension;
        data[campo] = dimension.data;
      }
    }
  }

  if (esComponente) {
    for (const campo of ['marca', 'modelo']) {
      if (body[campo] !== undefined) {
        const valor = textoOpcional(body[campo], campo, MAX_MARCA_MODELO);
        if (valor.error) return valor;
        data[campo] = valor.data;
      }
    }

    if (body.especificaciones !== undefined) {
      const especificaciones = body.especificaciones;
      if (
        especificaciones !== null &&
        (typeof especificaciones !== 'object' || Array.isArray(especificaciones))
      ) {
        return { error: 'Las especificaciones deben ser un objeto JSON o null.' };
      }
      data.especificaciones = especificaciones;
    }
  }

  return { data };
}

function crearControladorArticulo({
  repositorio,
  repositorioCategoria,
  entidadMovimiento,
  columnaMovimiento,
  etiqueta,
  etiquetaPlural,
  esComponente = false,
  conDimensiones = false,
}) {
  async function listar(req, res) {
    try {
      const articulos = await repo(repositorio).find({
        relations: { categoria: true },
        order: { nombre: 'ASC' },
      });
      return res.json(
        articulos.map((articulo) =>
          serializarDimensionesCm(articulo, conDimensiones),
        ),
      );
    } catch (error) {
      console.error(`Error al listar ${etiquetaPlural}:`, error);
      return res.status(500).json({
        error: `No se pudieron obtener ${etiquetaPlural}.`,
      });
    }
  }

  async function obtener(req, res) {
    try {
      const articulo = await repo(repositorio).findOne({
        where: { id: req.params.id },
        relations: { categoria: true },
      });
      if (!articulo) {
        return res.status(404).json({ error: 'Artículo no encontrado.' });
      }
      return res.json(serializarDimensionesCm(articulo, conDimensiones));
    } catch (error) {
      console.error(`Error al obtener ${etiqueta}:`, error);
      return res.status(500).json({ error: `No se pudo obtener ${etiqueta}.` });
    }
  }

  async function crear(req, res) {
    const body = req.body || {};
    const { data, error } = validarCamposArticulo(body, {
      creacion: true,
      esComponente,
      conDimensiones,
    });
    if (error) return res.status(400).json({ error });

    const stockInicial = vacio(body.stockActual)
      ? 0
      : enteroNoNegativo(body.stockActual);
    if (stockInicial === null) {
      return res.status(400).json({
        error: 'El stock inicial debe ser un entero mayor o igual a 0.',
      });
    }

    try {
      const creado = await AppDataSource.transaction(async (manager) => {
        const categoria = await manager
          .getRepository(repositorioCategoria)
          .findOneBy({ id: data.categoriaId });
        if (!categoria || !categoria.activo) {
          throw errorHttp(400, 'La categoría no existe o está inactiva.');
        }

        const articuloRepo = manager.getRepository(repositorio);
        const movimientoRepo = manager.getRepository('inventariomovimiento');
        const articulo = await articuloRepo.save(
          articuloRepo.create({
            ...data,
            stockActual: stockInicial,
            stockMinimo: data.stockMinimo ?? 0,
            activo: data.activo ?? true,
          }),
        );

        if (stockInicial > 0) {
          const movimiento = await movimientoRepo.save(
            movimientoRepo.create({
              tipo: 'ENTRADA',
              cantidad: stockInicial,
              motivo: 'Stock inicial',
              referencia: 'Creación de artículo',
              usuarioId: req.usuario?.id || null,
              materialId: null,
              gabineteId: null,
              accesorioId: null,
              componentePCId: null,
              [columnaMovimiento]: articulo.id,
            }),
          );
          await registrarEventosInventario({
            manager,
            entidad: entidadMovimiento,
            articulo,
            stockAnterior: 0,
            stockNuevo: stockInicial,
            movimiento,
          });
        }

        return articulo;
      });

      const articulo = await repo(repositorio).findOne({
        where: { id: creado.id },
        relations: { categoria: true },
      });
      return res
        .status(201)
        .json(serializarDimensionesCm(articulo, conDimensiones));
    } catch (err) {
      if (err.status) {
        return res.status(err.status).json({ error: err.message });
      }
      console.error(`Error al crear ${etiqueta}:`, err);
      return res.status(500).json({ error: `No se pudo crear ${etiqueta}.` });
    }
  }

  async function editar(req, res) {
    const body = { ...(req.body || {}) };
    // El stock solo se modifica mediante movimientos de inventario.
    delete body.stockActual;

    const { data, error } = validarCamposArticulo(body, {
      creacion: false,
      esComponente,
      conDimensiones,
    });
    if (error) return res.status(400).json({ error });

    try {
      const articuloRepo = repo(repositorio);
      const articulo = await articuloRepo.findOneBy({ id: req.params.id });
      if (!articulo) {
        return res.status(404).json({ error: 'Artículo no encontrado.' });
      }

      const categoriaId = data.categoriaId ?? articulo.categoriaId;
      const categoria = await repo(repositorioCategoria).findOneBy({
        id: categoriaId,
      });
      if (!categoria || !categoria.activo) {
        return res.status(400).json({
          error: 'La categoría no existe o está inactiva.',
        });
      }

      if (Object.keys(data).length > 0) {
        await articuloRepo.update({ id: articulo.id }, data);
      }
      return res.json(
        serializarDimensionesCm(
          await articuloRepo.findOne({
            where: { id: articulo.id },
            relations: { categoria: true },
          }),
          conDimensiones,
        ),
      );
    } catch (err) {
      console.error(`Error al editar ${etiqueta}:`, err);
      return res.status(500).json({ error: `No se pudo actualizar ${etiqueta}.` });
    }
  }

  async function cambiarEstado(req, res) {
    const { activo } = req.body || {};
    if (typeof activo !== 'boolean') {
      return res.status(400).json({ error: 'El estado no es válido.' });
    }

    try {
      const articuloRepo = repo(repositorio);
      const articulo = await articuloRepo.findOneBy({ id: req.params.id });
      if (!articulo) {
        return res.status(404).json({ error: 'Artículo no encontrado.' });
      }

      if (activo) {
        const categoria = await repo(repositorioCategoria).findOneBy({
          id: articulo.categoriaId,
        });
        if (!categoria || !categoria.activo) {
          return res.status(400).json({
            error: 'No se puede activar el artículo porque su categoría no existe o está inactiva.',
          });
        }
      }

      await articuloRepo.update({ id: articulo.id }, { activo });
      return res.json(
        serializarDimensionesCm(
          await articuloRepo.findOne({
            where: { id: articulo.id },
            relations: { categoria: true },
          }),
          conDimensiones,
        ),
      );
    } catch (error) {
      console.error(`Error al cambiar estado de ${etiqueta}:`, error);
      return res.status(500).json({
        error: `No se pudo cambiar el estado de ${etiqueta}.`,
      });
    }
  }

  return { listar, obtener, crear, editar, cambiarEstado };
}

module.exports = {
  categoriasAccesorios: crearControladorCategoria({
    repositorio: 'CategoriaAccesorio',
    etiqueta: 'accesorios',
  }),
  categoriasComponentes: crearControladorCategoria({
    repositorio: 'CategoriaComponente',
    etiqueta: 'componentes',
  }),
  accesorios: crearControladorArticulo({
    repositorio: 'Accesorio',
    repositorioCategoria: 'CategoriaAccesorio',
    entidadMovimiento: 'accesorio',
    columnaMovimiento: 'accesorioId',
    etiqueta: 'el accesorio',
    etiquetaPlural: 'los accesorios',
    conDimensiones: true,
  }),
  componentesPC: crearControladorArticulo({
    repositorio: 'ComponentePC',
    repositorioCategoria: 'CategoriaComponente',
    entidadMovimiento: 'componentePC',
    columnaMovimiento: 'componentePCId',
    etiqueta: 'el componente de PC',
    etiquetaPlural: 'los componentes de PC',
    esComponente: true,
    conDimensiones: true,
  }),
};
