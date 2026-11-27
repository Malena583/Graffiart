const test = require('node:test');
const assert = require('node:assert/strict');
const { AppDataSource } = require('../src/lib/data-source');
const {
  categoriasAccesorios,
  accesorios,
  componentesPC,
} = require('../src/controllers/catalogosInventario.controller');

function respuestaFalsa() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

test('crear accesorio registra stock inicial y movimiento ENTRADA en una transacción', async () => {
  const categoria = { id: 'categoria-1', activo: true };
  const articulos = [];
  const movimientos = [];
  const notificaciones = [];
  const articuloRepo = {
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      const articulo = { ...datos, id: 'accesorio-1' };
      articulos.push(articulo);
      return articulo;
    },
    findOne: async ({ where }) => {
      const articulo = articulos.find((item) => item.id === where.id);
      return articulo ? { ...articulo, categoria } : null;
    },
  };
  const movimientoRepo = {
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      const movimiento = { ...datos, id: 'movimiento-1' };
      movimientos.push(movimiento);
      return movimiento;
    },
  };
  const notificacionRepo = {
    findOneBy: async () => null,
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      const notificacion = { ...datos, id: `notificacion-${notificaciones.length + 1}` };
      notificaciones.push(notificacion);
      return notificacion;
    },
  };
  const manager = {
    getRepository(nombre) {
      if (nombre === 'CategoriaAccesorio') {
        return { findOneBy: async () => categoria };
      }
      if (nombre === 'Accesorio') return articuloRepo;
      if (nombre === 'inventariomovimiento') return movimientoRepo;
      if (nombre === 'notificacion') return notificacionRepo;
      throw new Error(`Repositorio inesperado: ${nombre}`);
    },
    query: async () => [],
  };
  const transactionOriginal = AppDataSource.transaction;
  const getRepositoryOriginal = AppDataSource.getRepository;
  AppDataSource.transaction = async (operation) => operation(manager);
  AppDataSource.getRepository = (nombre) => {
    assert.equal(nombre, 'Accesorio');
    return articuloRepo;
  };

  try {
    const res = respuestaFalsa();
    await accesorios.crear(
      {
        body: {
          nombre: 'Ventilador',
          categoriaId: categoria.id,
          costoUnitario: 10,
          precioVenta: 15,
          stockActual: 3,
          stockMinimo: 1,
        },
        usuario: { id: 'admin-1' },
      },
      res,
    );

    assert.equal(res.statusCode, 201);
    assert.equal(articulos[0].stockActual, 3);
    assert.equal(movimientos.length, 1);
    assert.equal(movimientos[0].tipo, 'ENTRADA');
    assert.equal(movimientos[0].cantidad, 3);
    assert.equal(movimientos[0].accesorioId, 'accesorio-1');
    assert.equal(movimientos[0].materialId, null);
    assert.equal(movimientos[0].gabineteId, null);
    assert.equal(movimientos[0].componentePCId, null);
    assert.equal(notificaciones[0].tipoEvento, 'NUEVO_INGRESO');
  } finally {
    AppDataSource.transaction = transactionOriginal;
    AppDataSource.getRepository = getRepositoryOriginal;
  }
});

test('no crea un artículo si su categoría está inactiva', async () => {
  let articuloCreado = false;
  const manager = {
    getRepository(nombre) {
      if (nombre === 'CategoriaAccesorio') {
        return { findOneBy: async () => ({ id: 'categoria-1', activo: false }) };
      }
      if (nombre === 'Accesorio') {
        return {
          create: (datos) => datos,
          save: async (datos) => {
            articuloCreado = true;
            return datos;
          },
        };
      }
      throw new Error(`Repositorio inesperado: ${nombre}`);
    },
  };
  const transactionOriginal = AppDataSource.transaction;
  AppDataSource.transaction = async (operation) => operation(manager);

  try {
    const res = respuestaFalsa();
    await accesorios.crear(
      {
        body: {
          nombre: 'Ventilador',
          categoriaId: 'categoria-1',
          costoUnitario: 10,
          precioVenta: 15,
        },
      },
      res,
    );

    assert.equal(res.statusCode, 400);
    assert.equal(articuloCreado, false);
  } finally {
    AppDataSource.transaction = transactionOriginal;
  }
});

test('las categorías se crean y desactivan sin borrado físico', async () => {
  const categoria = { id: 'categoria-1', activo: true };
  const categoriaRepo = {
    create: (datos) => ({ ...datos }),
    save: async (datos) => Object.assign(categoria, datos),
    findOneBy: async () => categoria,
    update: async (_criterio, datos) => Object.assign(categoria, datos),
  };
  const getRepositoryOriginal = AppDataSource.getRepository;
  AppDataSource.getRepository = (nombre) => {
    assert.equal(nombre, 'CategoriaAccesorio');
    return categoriaRepo;
  };

  try {
    const crearRes = respuestaFalsa();
    await categoriasAccesorios.crear(
      { body: { nombre: 'Refrigeración', descripcion: 'Accesorios térmicos' } },
      crearRes,
    );
    assert.equal(crearRes.statusCode, 201);
    assert.equal(categoria.activo, true);

    const estadoRes = respuestaFalsa();
    await categoriasAccesorios.cambiarEstado(
      { params: { id: categoria.id }, body: { activo: false } },
      estadoRes,
    );
    assert.equal(estadoRes.statusCode, 200);
    assert.equal(categoria.activo, false);
  } finally {
    AppDataSource.getRepository = getRepositoryOriginal;
  }
});

test('crear componente conserva marca, modelo y especificaciones técnicas', async () => {
  const categoria = { id: 'categoria-pc', activo: true };
  let articuloGuardado;
  let movimientoRegistrado = false;
  const articuloRepo = {
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      articuloGuardado = { ...datos, id: 'componente-1' };
      return articuloGuardado;
    },
    findOne: async () => articuloGuardado,
  };
  const manager = {
    getRepository(nombre) {
      if (nombre === 'CategoriaComponente') {
        return { findOneBy: async () => categoria };
      }
      if (nombre === 'ComponentePC') return articuloRepo;
      if (nombre === 'inventariomovimiento') {
        return {
          create: (datos) => datos,
          save: async (datos) => {
            movimientoRegistrado = true;
            return datos;
          },
        };
      }
      throw new Error(`Repositorio inesperado: ${nombre}`);
    },
  };
  const transactionOriginal = AppDataSource.transaction;
  const getRepositoryOriginal = AppDataSource.getRepository;
  AppDataSource.transaction = async (operation) => operation(manager);
  AppDataSource.getRepository = (nombre) => {
    assert.equal(nombre, 'ComponentePC');
    return articuloRepo;
  };
  const especificaciones = { socket: 'AM5', nucleos: 8 };

  try {
    const res = respuestaFalsa();
    await componentesPC.crear(
      {
        body: {
          nombre: 'Procesador',
          categoriaId: categoria.id,
          costoUnitario: 100,
          precioVenta: 130,
          marca: 'Marca',
          modelo: 'Modelo 1',
          especificaciones,
        },
      },
      res,
    );

    assert.equal(res.statusCode, 201);
    assert.equal(articuloGuardado.marca, 'Marca');
    assert.equal(articuloGuardado.modelo, 'Modelo 1');
    assert.deepEqual(articuloGuardado.especificaciones, especificaciones);
    assert.equal(articuloGuardado.stockActual, 0);
    assert.equal(movimientoRegistrado, false);
  } finally {
    AppDataSource.transaction = transactionOriginal;
    AppDataSource.getRepository = getRepositoryOriginal;
  }
});

test('la edición ignora stockActual y no activa artículos de categorías inactivas', async () => {
  const articulo = {
    id: 'accesorio-1',
    categoriaId: 'categoria-1',
    nombre: 'Ventilador',
    stockActual: 4,
  };
  let cambios;
  let categoriaActiva = true;
  const articuloRepo = {
    findOneBy: async () => articulo,
    update: async (_criterio, datos) => {
      cambios = datos;
      Object.assign(articulo, datos);
    },
    findOne: async () => articulo,
  };
  const getRepositoryOriginal = AppDataSource.getRepository;
  AppDataSource.getRepository = (nombre) => {
    if (nombre === 'Accesorio') return articuloRepo;
    if (nombre === 'CategoriaAccesorio') {
      return {
        findOneBy: async () => ({
          id: 'categoria-1',
          activo: categoriaActiva,
        }),
      };
    }
    throw new Error(`Repositorio inesperado: ${nombre}`);
  };

  try {
    const editRes = respuestaFalsa();
    await accesorios.editar(
      {
        params: { id: articulo.id },
        body: { nombre: 'Ventilador actualizado', stockActual: 99 },
      },
      editRes,
    );
    assert.equal(editRes.statusCode, 200);
    assert.deepEqual(cambios, { nombre: 'Ventilador actualizado' });
    assert.equal(articulo.stockActual, 4);

    categoriaActiva = false;
    const activateRes = respuestaFalsa();
    await accesorios.cambiarEstado(
      { params: { id: articulo.id }, body: { activo: true } },
      activateRes,
    );
    assert.equal(activateRes.statusCode, 400);
    assert.deepEqual(cambios, { nombre: 'Ventilador actualizado' });
  } finally {
    AppDataSource.getRepository = getRepositoryOriginal;
  }
});
