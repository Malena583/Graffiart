const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const {
  readMysqlTestConfig,
  createMysqlTestDataSource,
  assertSelectedDatabase,
  assertTableNames,
} = require('../tests-support/mysql-test-data-source');
const {
  registrarNotificacion,
  listarNotificaciones,
  contarNoLeidas,
  marcarNotificacionLeida,
} = require('../src/lib/notificacion.service');

const EXPECTED_TABLES = ['notificacion', 'notificacionlectura', 'usuario'];
const { databaseName } = readMysqlTestConfig();
const dataSource = createMysqlTestDataSource();

test.before(async () => {
  await dataSource.initialize();
  try {
    await assertSelectedDatabase(dataSource, databaseName);
    await assertTableNames(dataSource, EXPECTED_TABLES);

    for (const table of EXPECTED_TABLES) {
      const [row] = await dataSource.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
      if (Number(row.total) !== 0) {
        throw new Error(`La tabla ${table} no está vacía; no se iniciarán las pruebas.`);
      }
    }
  } catch (error) {
    await dataSource.destroy();
    throw error;
  }
});

test.after(async () => {
  if (dataSource.isInitialized) await dataSource.destroy();
});

function crearFixture() {
  return {
    notificationIds: new Set(),
    eventKeys: new Set(),
    administratorIds: new Set(),
    readIds: new Set(),
    readPairs: new Map(),
  };
}

async function limpiarFixture(fixture) {
  const errores = [];
  const ejecutar = async (sql, parametros) => {
    try {
      await dataSource.query(sql, parametros);
    } catch (error) {
      errores.push(error);
    }
  };

  for (const id of fixture.readIds) {
    await ejecutar('DELETE FROM notificacionlectura WHERE id = ?', [id]);
  }
  for (const { notificacionId, administradorId } of fixture.readPairs.values()) {
    await ejecutar(
      `DELETE FROM notificacionlectura
       WHERE notificacionId = ? AND administradorId = ?`,
      [notificacionId, administradorId],
    );
  }
  for (const id of fixture.notificationIds) {
    await ejecutar('DELETE FROM notificacion WHERE id = ?', [id]);
  }
  for (const claveEvento of fixture.eventKeys) {
    await ejecutar('DELETE FROM notificacion WHERE claveEvento = ?', [claveEvento]);
  }
  for (const id of fixture.administratorIds) {
    await ejecutar('DELETE FROM usuario WHERE id = ?', [id]);
  }

  if (errores.length > 0) {
    throw new AggregateError(errores, 'No se pudieron limpiar todos los fixtures MySQL.');
  }
}

function registrarLimpiezaDePrueba(t, fixture) {
  t.after(() => limpiarFixture(fixture));
}

function crearClaveEvento(fixture) {
  const clave = `mysql-test:${randomUUID()}`;
  fixture.eventKeys.add(clave);
  return clave;
}

function crearIdPrueba() {
  return `mysql-test:${randomUUID()}`;
}

async function crearAdministrador(fixture) {
  const id = crearIdPrueba();
  fixture.administratorIds.add(id);
  await dataSource.query('INSERT INTO usuario (id) VALUES (?)', [id]);
  return id;
}

async function crearNotificacion(fixture, claveEvento = crearClaveEvento(fixture)) {
  fixture.eventKeys.add(claveEvento);
  const notificacion = await registrarNotificacion({
    tipoEvento: 'PEDIDO_NUEVO',
    titulo: 'Aviso de integración',
    resumen: 'Notificación generada por una prueba de integración.',
    claveEvento,
  }, dataSource.manager);
  fixture.notificationIds.add(notificacion.id);
  return notificacion;
}

async function marcarLeida(fixture, notificacionId, administradorId) {
  const clavePar = JSON.stringify([notificacionId, administradorId]);
  fixture.readPairs.set(clavePar, { notificacionId, administradorId });
  const lectura = await marcarNotificacionLeida(
    notificacionId,
    administradorId,
    dataSource.manager,
  );
  if (lectura?.id) fixture.readIds.add(lectura.id);
  return lectura;
}

function crearBarrera(participantes) {
  let llegadas = 0;
  let liberar;
  const espera = new Promise((resolve) => { liberar = resolve; });

  return async () => {
    llegadas += 1;
    if (llegadas === participantes) liberar();
    await espera;
  };
}

function managerConBarreraTrasLectura(manager, barrera) {
  return {
    getRepository(nombre) {
      const repositorio = manager.getRepository(nombre);
      return {
        findOneBy: async (...args) => {
          const resultado = await repositorio.findOneBy(...args);
          await barrera();
          return resultado;
        },
        create: repositorio.create.bind(repositorio),
        save: repositorio.save.bind(repositorio),
      };
    },
    query: manager.query.bind(manager),
  };
}

function esErrorDeClaveForanea(error) {
  return error.code === 'ER_NO_REFERENCED_ROW_2' || error.errno === 1452;
}

test('dos transacciones concurrentes comparten una sola notificación por clave', async (t) => {
  const fixture = crearFixture();
  registrarLimpiezaDePrueba(t, fixture);
  const claveEvento = crearClaveEvento(fixture);
  const barrera = crearBarrera(2);
  const datos = {
    tipoEvento: 'PEDIDO_NUEVO',
    titulo: 'Nuevo pedido',
    resumen: 'Evento concurrente.',
    claveEvento,
  };

  const resultados = await Promise.allSettled(
    [1, 2].map(() => dataSource.transaction(
      'REPEATABLE READ',
      async (manager) => {
        const notificacion = await registrarNotificacion(
          datos,
          managerConBarreraTrasLectura(manager, barrera),
        );
        fixture.notificationIds.add(notificacion.id);
        return notificacion;
      },
    )),
  );
  const rechazados = resultados.filter((resultado) => resultado.status === 'rejected');
  assert.deepEqual(rechazados, []);

  const ids = resultados.map((resultado) => resultado.value.id);
  assert.equal(ids[0], ids[1]);
  const [conteo] = await dataSource.query(
    'SELECT COUNT(*) AS total FROM notificacion WHERE claveEvento = ?',
    [claveEvento],
  );
  assert.equal(Number(conteo.total), 1);
});

test('las lecturas y los contadores permanecen individuales por administrador', async (t) => {
  const fixture = crearFixture();
  registrarLimpiezaDePrueba(t, fixture);
  const administradorA = await crearAdministrador(fixture);
  const administradorB = await crearAdministrador(fixture);
  const notificacion = await crearNotificacion(fixture);

  await marcarLeida(fixture, notificacion.id, administradorA);

  assert.equal(await contarNoLeidas(administradorA, dataSource.manager), 0);
  assert.equal(await contarNoLeidas(administradorB, dataSource.manager), 1);
  const listaA = await listarNotificaciones(administradorA, {}, dataSource.manager);
  const listaB = await listarNotificaciones(administradorB, {}, dataSource.manager);
  assert.equal(listaA.notificaciones[0].leida, true);
  assert.equal(listaB.notificaciones[0].leida, false);
});

test('rollback elimina la notificación creada dentro de la transacción', async (t) => {
  const fixture = crearFixture();
  registrarLimpiezaDePrueba(t, fixture);
  const claveEvento = crearClaveEvento(fixture);
  await assert.rejects(
    dataSource.transaction('REPEATABLE READ', async (manager) => {
      const notificacion = await registrarNotificacion({
        tipoEvento: 'PEDIDO_NUEVO',
        titulo: 'Debe revertirse',
        resumen: 'Este registro no debe persistir.',
        claveEvento,
      }, manager);
      fixture.notificationIds.add(notificacion.id);
      throw new Error('forzar rollback de prueba');
    }),
    /forzar rollback de prueba/,
  );

  const [conteo] = await dataSource.query(
    'SELECT COUNT(*) AS total FROM notificacion WHERE claveEvento = ?',
    [claveEvento],
  );
  assert.equal(Number(conteo.total), 0);
});

test('unicidad, claves foráneas y cascadas se aplican en MySQL', async (t) => {
  const fixture = crearFixture();
  registrarLimpiezaDePrueba(t, fixture);
  const administradorA = await crearAdministrador(fixture);
  const administradorB = await crearAdministrador(fixture);
  const notificacion = await crearNotificacion(fixture);

  await marcarLeida(fixture, notificacion.id, administradorA);
  await marcarLeida(fixture, notificacion.id, administradorA);
  const [lecturasDuplicadas] = await dataSource.query(
    `SELECT COUNT(*) AS total FROM notificacionlectura
     WHERE notificacionId = ? AND administradorId = ?`,
    [notificacion.id, administradorA],
  );
  assert.equal(Number(lecturasDuplicadas.total), 1);

  const lecturaAdminInexistenteId = crearIdPrueba();
  fixture.readIds.add(lecturaAdminInexistenteId);
  await assert.rejects(
    dataSource.query(
      `INSERT INTO notificacionlectura (id, notificacionId, administradorId)
       VALUES (?, ?, ?)`,
      [lecturaAdminInexistenteId, notificacion.id, crearIdPrueba()],
    ),
    esErrorDeClaveForanea,
  );
  const lecturaNotificacionInexistenteId = crearIdPrueba();
  fixture.readIds.add(lecturaNotificacionInexistenteId);
  await assert.rejects(
    dataSource.query(
      `INSERT INTO notificacionlectura (id, notificacionId, administradorId)
       VALUES (?, ?, ?)`,
      [lecturaNotificacionInexistenteId, crearIdPrueba(), administradorA],
    ),
    esErrorDeClaveForanea,
  );

  await marcarLeida(fixture, notificacion.id, administradorB);
  await dataSource.query('DELETE FROM usuario WHERE id = ?', [administradorA]);
  const [lecturasAdministradorA] = await dataSource.query(
    'SELECT COUNT(*) AS total FROM notificacionlectura WHERE administradorId = ?',
    [administradorA],
  );
  const [lecturasAdministradorB] = await dataSource.query(
    'SELECT COUNT(*) AS total FROM notificacionlectura WHERE administradorId = ?',
    [administradorB],
  );
  const [notificacionesRestantes] = await dataSource.query(
    'SELECT COUNT(*) AS total FROM notificacion WHERE id = ?',
    [notificacion.id],
  );
  assert.equal(Number(lecturasAdministradorA.total), 0);
  assert.equal(Number(lecturasAdministradorB.total), 1);
  assert.equal(Number(notificacionesRestantes.total), 1);

  await dataSource.query('DELETE FROM notificacion WHERE id = ?', [notificacion.id]);
  const [lecturasTrasEliminarNotificacion] = await dataSource.query(
    'SELECT COUNT(*) AS total FROM notificacionlectura WHERE notificacionId = ?',
    [notificacion.id],
  );
  assert.equal(Number(lecturasTrasEliminarNotificacion.total), 0);
});
