const test = require('node:test');
const assert = require('node:assert/strict');
const { AppDataSource } = require('../src/lib/data-source');
const { registrarEventosInventario } = require('../src/lib/notificacionInventario');
const {
  crearMovimiento,
  listarMovimientos,
} = require('../src/controllers/inventarioMovimiento.controller');
const { crearPedido } = require('../src/controllers/pedido.controller');

function crearManagerMemoria() {
  const notificaciones = [];
  let secuencia = 0;
  const repositorio = {
    findOneBy: async ({ claveEvento }) =>
      notificaciones.find((item) => item.claveEvento === claveEvento) || null,
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      const guardada = {
        ...datos,
        id: `notificacion-${++secuencia}`,
        createdAt: new Date(),
      };
      notificaciones.push(guardada);
      return guardada;
    },
  };
  const manager = {
    getRepository(nombre) {
      assert.equal(nombre, 'notificacion');
      return repositorio;
    },
    query: async (sql, parametros) => {
      assert.match(sql, /FOR SHARE/i);
      const existente = notificaciones.find(
        (item) => item.claveEvento === parametros[0],
      );
      return existente ? [existente] : [];
    },
  };

  return { manager, notificaciones };
}

function movimiento(id, tipo) {
  return { id: `movimiento-${id}`, tipo };
}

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

test('avisa al cruzar el mínimo, al agotarse y permite un nuevo aviso tras recuperarse', async () => {
  const { manager, notificaciones } = crearManagerMemoria();
  const articulo = {
    id: 'material-1',
    nombre: 'Madera',
    stockMinimo: 5,
  };
  const registrar = (stockAnterior, stockNuevo, tipo, id) =>
    registrarEventosInventario({
      manager,
      entidad: 'material',
      articulo,
      stockAnterior,
      stockNuevo,
      movimiento: movimiento(id, tipo),
    });

  await registrar(8, 5, 'SALIDA', 1);
  await registrar(8, 5, 'SALIDA', 1);
  await registrar(5, 4, 'SALIDA', 2);
  await registrar(4, 0, 'SALIDA', 3);
  await registrar(0, 0, 'AJUSTE', 4);
  await registrar(0, 10, 'ENTRADA', 5);
  await registrar(10, 4, 'SALIDA', 6);

  assert.deepEqual(
    notificaciones.map((item) => item.tipoEvento),
    ['STOCK_BAJO', 'STOCK_AGOTADO', 'NUEVO_INGRESO', 'STOCK_BAJO'],
  );
  assert.notEqual(notificaciones[0].claveEvento, notificaciones[3].claveEvento);
  assert.equal(notificaciones[0].recursoTipo, 'MATERIAL');
  assert.equal(notificaciones[0].recursoId, articulo.id);
  assert.match(notificaciones[0].resumen, /stock actual 5; stock mínimo 5/i);
  assert.match(notificaciones[1].resumen, /stock actual 0/i);
  assert.match(notificaciones[2].resumen, /stock actual 10/i);
});

test('solo una ENTRADA que aumenta stock genera NUEVO_INGRESO', async () => {
  const { manager, notificaciones } = crearManagerMemoria();
  const articulo = { id: 'gabinete-1', nombre: 'Gabinete', stockMinimo: 2 };

  await registrarEventosInventario({
    manager,
    entidad: 'gabinete',
    articulo,
    stockAnterior: 5,
    stockNuevo: 8,
    movimiento: movimiento(1, 'ENTRADA'),
  });
  await registrarEventosInventario({
    manager,
    entidad: 'gabinete',
    articulo,
    stockAnterior: 8,
    stockNuevo: 10,
    movimiento: movimiento(2, 'AJUSTE'),
  });
  await registrarEventosInventario({
    manager,
    entidad: 'gabinete',
    articulo,
    stockAnterior: 10,
    stockNuevo: 10,
    movimiento: movimiento(3, 'ENTRADA'),
  });

  assert.deepEqual(
    notificaciones.map((item) => item.tipoEvento),
    ['NUEVO_INGRESO'],
  );
});

test('el endpoint de movimientos registra el ingreso en la transacción de stock', async () => {
  const { manager: notificacionesManager, notificaciones } = crearManagerMemoria();
  const notificacionRepo = notificacionesManager.getRepository('notificacion');
  const articulo = {
    id: 'material-entrada',
    nombre: 'Madera',
    stockActual: 4,
    stockMinimo: 5,
    activo: true,
  };
  const movimientoRepo = {
    create: (datos) => ({ ...datos }),
    save: async (datos) => ({ ...datos, id: 'movimiento-entrada' }),
  };
  const manager = {
    getRepository(nombre) {
      if (nombre === 'notificacion') return notificacionRepo;
      if (nombre === 'material') {
        return {
          findOne: async () => articulo,
          save: async (value) => value,
        };
      }
      if (nombre === 'inventariomovimiento') return movimientoRepo;
      throw new Error(`Repositorio inesperado: ${nombre}`);
    },
    query: notificacionesManager.query,
  };
  const transactionOriginal = AppDataSource.transaction;
  AppDataSource.transaction = async (operation) => operation(manager);

  try {
    const res = respuestaFalsa();
    await crearMovimiento({
      body: {
        entidad: 'material',
        articuloId: articulo.id,
        tipo: 'ENTRADA',
        cantidad: 2,
      },
      usuario: { id: 'admin-1' },
    }, res);

    assert.equal(res.statusCode, 201);
    assert.equal(articulo.stockActual, 6);
    assert.deepEqual(notificaciones.map((item) => item.tipoEvento), ['NUEVO_INGRESO']);
  } finally {
    AppDataSource.transaction = transactionOriginal;
  }
});

test('el endpoint mueve stock de los cuatro tipos con una sola referencia', async () => {
  const articulos = [
    {
      entidad: 'material',
      repositorio: 'material',
      columnaId: 'materialId',
      recursoTipo: 'MATERIAL',
    },
    {
      entidad: 'gabinete',
      repositorio: 'gabinete',
      columnaId: 'gabineteId',
      recursoTipo: 'GABINETE',
    },
    {
      entidad: 'accesorio',
      repositorio: 'Accesorio',
      columnaId: 'accesorioId',
      recursoTipo: 'ACCESORIO',
    },
    {
      entidad: 'componentePC',
      repositorio: 'ComponentePC',
      columnaId: 'componentePCId',
      recursoTipo: 'COMPONENTE_PC',
    },
  ];

  for (const [indice, configuracion] of articulos.entries()) {
    const { manager: notificacionesManager, notificaciones } = crearManagerMemoria();
    const notificacionRepo = notificacionesManager.getRepository('notificacion');
    const articulo = {
      id: `${configuracion.entidad}-1`,
      nombre: 'Artículo nuevo',
      stockActual: 2,
      stockMinimo: 1,
      activo: true,
    };
    const articuloRepo = {
      findOne: async (opciones) => {
        assert.equal(opciones.lock.mode, 'pessimistic_write');
        return articulo;
      },
      save: async (value) => value,
    };
    let movimientoGuardado;
    const movimientoRepo = {
      create: (datos) => ({ ...datos }),
      save: async (datos) => {
        movimientoGuardado = { ...datos, id: `movimiento-${indice}` };
        return movimientoGuardado;
      },
    };
    const manager = {
      getRepository(nombre) {
        if (nombre === 'notificacion') return notificacionRepo;
        if (nombre === configuracion.repositorio) return articuloRepo;
        if (nombre === 'inventariomovimiento') return movimientoRepo;
        throw new Error(`Repositorio inesperado: ${nombre}`);
      },
      query: notificacionesManager.query,
    };
    const transactionOriginal = AppDataSource.transaction;
    AppDataSource.transaction = async (operation) => operation(manager);

    try {
      const res = respuestaFalsa();
      await crearMovimiento({
        body: {
          entidad: configuracion.entidad,
          articuloId: articulo.id,
          tipo: 'SALIDA',
          cantidad: 1,
        },
      }, res);

      assert.equal(res.statusCode, 201);
      assert.equal(articulo.stockActual, 1);
      assert.equal(movimientoGuardado[configuracion.columnaId], articulo.id);
      for (const columnaId of [
        'materialId',
        'gabineteId',
        'accesorioId',
        'componentePCId',
      ]) {
        if (columnaId !== configuracion.columnaId) {
          assert.equal(movimientoGuardado[columnaId], null);
        }
      }
      assert.equal(notificaciones[0].recursoTipo, configuracion.recursoTipo);
      assert.equal(notificaciones[0].recursoId, articulo.id);
    } finally {
      AppDataSource.transaction = transactionOriginal;
    }
  }
});

test('el listado carga la relación y la clave foránea de los cuatro tipos de artículo', async () => {
  const movimientos = [
    { materialId: 'material-1', material: { id: 'material-1', nombre: 'Madera' } },
    { gabineteId: 'gabinete-1', gabinete: { id: 'gabinete-1', nombre: 'Gabinete' } },
    { accesorioId: 'accesorio-1', accesorio: { id: 'accesorio-1', nombre: 'Ventilador' } },
    {
      componentePCId: 'componente-1',
      componentePC: {
        id: 'componente-1',
        nombre: 'Procesador',
        marca: 'Marca',
        modelo: 'Modelo',
      },
    },
  ];
  const getRepositoryOriginal = AppDataSource.getRepository;
  let opcionesConsulta;
  AppDataSource.getRepository = (nombre) => {
    assert.equal(nombre, 'inventariomovimiento');
    return {
      find: async (opciones) => {
        opcionesConsulta = opciones;
        return movimientos;
      },
    };
  };

  try {
    const res = respuestaFalsa();
    await listarMovimientos({}, res);

    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body, movimientos);
    for (const relacion of ['material', 'gabinete', 'accesorio', 'componentePC']) {
      assert.equal(opcionesConsulta.relations[relacion], true);
    }
    for (const columnaId of [
      'materialId',
      'gabineteId',
      'accesorioId',
      'componentePCId',
    ]) {
      assert.equal(opcionesConsulta.select[columnaId], true);
    }
  } finally {
    AppDataSource.getRepository = getRepositoryOriginal;
  }
});

test('crear un pedido conserva NUEVO_PEDIDO y notifica el stock que cruza el mínimo', async () => {
  const { manager: notificacionesManager, notificaciones } = crearManagerMemoria();
  const notificacionRepo = notificacionesManager.getRepository('notificacion');
  const gabinete = {
    id: 'gabinete-pedido',
    nombre: 'Gabinete de prueba',
    activo: true,
    costoUnitario: 25,
    stockActual: 2,
    stockMinimo: 1,
  };
  const manager = {
    getRepository(nombre) {
      if (nombre === 'notificacion') return notificacionRepo;
      if (nombre === 'pedido') {
        return {
          create: (datos) => ({ ...datos }),
          save: async (datos) => ({ ...datos, id: 'pedido-prueba' }),
        };
      }
      if (nombre === 'detallepedido') {
        return {
          create: (datos) => ({ ...datos }),
          save: async (datos) => datos,
        };
      }
      if (nombre === 'gabinete') {
        return {
          findOne: async () => gabinete,
          update: async (_criterio, cambios) => {
            Object.assign(gabinete, cambios);
            return { affected: 1 };
          },
        };
      }
      if (nombre === 'material' || nombre === 'tamanoconfigurador' || nombre === 'colorconfigurador') {
        return {};
      }
      if (nombre === 'inventariomovimiento') {
        return {
          create: (datos) => ({ ...datos }),
          save: async (datos) => ({ ...datos, id: 'movimiento-pedido' }),
        };
      }
      throw new Error(`Repositorio inesperado: ${nombre}`);
    },
    query: notificacionesManager.query,
  };
  const transactionOriginal = AppDataSource.transaction;
  AppDataSource.transaction = async (operation) => operation(manager);

  try {
    const res = respuestaFalsa();
    await crearPedido({
      body: {
        cliente: {
          nombre: 'Cliente de prueba',
          email: 'cliente@example.test',
          direccionEnvio: 'Calle 1',
          localidad: 'Ciudad',
          provincia: 'Provincia',
        },
        items: [{ tipo: 'GABINETE', gabineteId: gabinete.id, cantidad: 1 }],
        metodoPago: 'SIMULADO',
      },
    }, res);

    assert.equal(res.statusCode, 201);
    assert.deepEqual(
      notificaciones.map((item) => item.tipoEvento),
      ['NUEVO_PEDIDO', 'STOCK_BAJO'],
    );
    assert.equal(gabinete.stockActual, 1);
  } finally {
    AppDataSource.transaction = transactionOriginal;
  }
});

test('una transacción simulada fallida descarta la notificación creada en ella', async () => {
  const persistidas = [];
  let secuencia = 0;
  const transaction = async (operacion) => {
    const pendientes = [];
    const repositorio = {
      findOneBy: async ({ claveEvento }) =>
        [...persistidas, ...pendientes].find(
          (item) => item.claveEvento === claveEvento,
        ) || null,
      create: (datos) => ({ ...datos }),
      save: async (datos) => {
        const guardada = { ...datos, id: `notificacion-${++secuencia}` };
        pendientes.push(guardada);
        return guardada;
      },
    };
    const manager = {
      getRepository: () => repositorio,
      query: async (sql, parametros) => {
        assert.match(sql, /FOR SHARE/i);
        const existente = [...persistidas, ...pendientes].find(
          (item) => item.claveEvento === parametros[0],
        );
        return existente ? [existente] : [];
      },
    };

    const resultado = await operacion(manager);
    persistidas.push(...pendientes);
    return resultado;
  };

  await assert.rejects(
    transaction(async (manager) => {
      await registrarEventosInventario({
        manager,
        entidad: 'material',
        articulo: { id: 'material-2', nombre: 'Metal', stockMinimo: 1 },
        stockAnterior: 3,
        stockNuevo: 1,
        movimiento: movimiento(4, 'SALIDA'),
      });
      throw new Error('fallo de operación');
    }),
    /fallo de operación/,
  );

  assert.equal(persistidas.length, 0);
});
