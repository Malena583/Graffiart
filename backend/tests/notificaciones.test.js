const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { AppDataSource } = require('../src/lib/data-source');
const { JWT_ALGORITHM, JWT_SECRET } = require('../src/lib/jwt');
const {
  registrarNotificacion,
  listarNotificaciones,
  contarNoLeidas,
  marcarNotificacionLeida,
  marcarTodasLeidas,
} = require('../src/lib/notificacion.service');
const {
  listar,
  marcarLeida,
} = require('../src/controllers/notificacion.controller');
const notificacionRoutes = require('../src/routes/notificacion.routes');
const Migration = require('../src/migrations/1795700000000-CrearNotificaciones');
const migration = new Migration();

function crearBaseEnMemoria() {
  const notificaciones = [];
  const lecturas = [];
  let secuencia = 0;

  const repositorioNotificaciones = {
    findOneBy: async ({ claveEvento }) =>
      notificaciones.find((item) => item.claveEvento === claveEvento) || null,
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      const existente = notificaciones.find(
        (item) => item.claveEvento === datos.claveEvento,
      );
      if (existente) {
        const error = new Error('Duplicate event key');
        error.code = 'ER_DUP_ENTRY';
        throw error;
      }

      const guardada = {
        ...datos,
        id: `notificacion-${++secuencia}`,
        createdAt: new Date(`2026-01-0${secuencia}T00:00:00.000Z`),
      };
      notificaciones.push(guardada);
      return guardada;
    },
  };

  const manager = {
    getRepository(nombre) {
      assert.equal(nombre, 'notificacion');
      return repositorioNotificaciones;
    },
    async query(sql, parametros = []) {
      const consulta = sql.replace(/\s+/g, ' ').trim().toLowerCase();

      if (consulta.startsWith('select n.id')) {
        const [administradorId, limite, offset] = parametros;
        const ordenadas = [...notificaciones].sort(
          (a, b) => b.createdAt - a.createdAt || b.id.localeCompare(a.id),
        );
        return ordenadas.slice(offset, offset + limite).map((notificacion) => {
          const lectura = lecturas.find(
            (item) =>
              item.notificacionId === notificacion.id &&
              item.administradorId === administradorId,
          );
          return {
            ...notificacion,
            leida: lectura ? 1 : 0,
            leidaEn: lectura?.leidaEn ?? null,
          };
        });
      }

      if (consulta.includes('count(*) as total') && consulta.includes('left join')) {
        const [administradorId] = parametros;
        return [{
          total: notificaciones.filter(
            (notificacion) => !lecturas.some(
              (lectura) =>
                lectura.notificacionId === notificacion.id &&
                lectura.administradorId === administradorId,
            ),
          ).length,
        }];
      }

      if (consulta === 'select count(*) as total from notificacion') {
        return [{ total: notificaciones.length }];
      }

      if (consulta.startsWith('select id from notificacion where id =')) {
        const [id] = parametros;
        return notificaciones.some((item) => item.id === id) ? [{ id }] : [];
      }

      if (consulta.startsWith('insert into notificacionlectura') && consulta.includes('select uuid()')) {
        const [administradorId] = parametros;
        let affectedRows = 0;
        for (const notificacion of notificaciones) {
          const existe = lecturas.some(
            (lectura) =>
              lectura.notificacionId === notificacion.id &&
              lectura.administradorId === administradorId,
          );
          if (!existe) {
            lecturas.push({
              id: `lectura-${++secuencia}`,
              notificacionId: notificacion.id,
              administradorId,
              leidaEn: new Date(),
            });
            affectedRows += 1;
          }
        }
        return { affectedRows };
      }

      if (consulta.startsWith('insert into notificacionlectura')) {
        const [notificacionId, administradorId] = parametros;
        const existe = lecturas.some(
          (lectura) =>
            lectura.notificacionId === notificacionId &&
            lectura.administradorId === administradorId,
        );
        if (existe) {
          const error = new Error('Duplicate notification read');
          error.code = 'ER_DUP_ENTRY';
          throw error;
        }

        lecturas.push({
          id: `lectura-${++secuencia}`,
          notificacionId,
          administradorId,
          leidaEn: new Date(),
        });
        return { affectedRows: 1 };
      }

      if (consulta.startsWith('select id, notificacionid')) {
        const [notificacionId, administradorId] = parametros;
        const lectura = lecturas.find(
          (item) =>
            item.notificacionId === notificacionId &&
            item.administradorId === administradorId,
        );
        return lectura ? [lectura] : [];
      }

      throw new Error(`Consulta no simulada: ${consulta}`);
    },
  };

  return { manager, notificaciones, lecturas };
}

function respuestaFalsa() {
  return {
    statusCode: 200,
    body: null,
    status(codigo) {
      this.statusCode = codigo;
      return this;
    },
    json(contenido) {
      this.body = contenido;
      return this;
    },
  };
}

test('registra una notificación con la clave del evento', async () => {
  const { manager, notificaciones } = crearBaseEnMemoria();
  const guardada = await registrarNotificacion({
    tipoEvento: 'PEDIDO_NUEVO',
    titulo: 'Nuevo pedido',
    resumen: 'Se recibió un pedido.',
    claveEvento: 'pedido:pedido-1:nuevo',
    recursoTipo: 'pedido',
    recursoId: 'pedido-1',
  }, manager);

  assert.equal(notificaciones.length, 1);
  assert.equal(guardada.claveEvento, 'pedido:pedido-1:nuevo');
  assert.equal(guardada.recursoId, 'pedido-1');
});

test('devuelve la notificación existente si la clave ya fue registrada', async () => {
  const { manager, notificaciones } = crearBaseEnMemoria();
  const datos = {
    tipoEvento: 'PEDIDO_NUEVO',
    titulo: 'Nuevo pedido',
    resumen: 'Se recibió un pedido.',
    claveEvento: 'pedido:pedido-2:nuevo',
  };
  const primera = await registrarNotificacion(datos, manager);
  const segunda = await registrarNotificacion(datos, manager);

  assert.equal(notificaciones.length, 1);
  assert.equal(segunda.id, primera.id);
});

test('usa una lectura actual para recuperar un conflicto de clave simulado', async () => {
  const existente = {
    id: 'notificacion-existente',
    claveEvento: 'pedido:pedido-3:nuevo',
  };
  let consultasExistencia = 0;
  const manager = {
    getRepository: () => ({
      findOneBy: async () => {
        consultasExistencia += 1;
        return consultasExistencia === 1 ? null : existente;
      },
      create: (datos) => datos,
      save: async () => {
        const error = new Error('Duplicate event key');
        error.code = 'ER_DUP_ENTRY';
        throw error;
      },
    }),
    query: async (sql, parametros) => {
      assert.match(sql, /FOR SHARE/i);
      assert.deepEqual(parametros, [existente.claveEvento]);
      return [existente];
    },
  };

  const resultado = await registrarNotificacion({
    tipoEvento: 'PEDIDO_NUEVO',
    titulo: 'Nuevo pedido',
    resumen: 'Se recibió un pedido.',
    claveEvento: existente.claveEvento,
  }, manager);

  assert.equal(resultado, existente);
  assert.equal(consultasExistencia, 1);
});

test('propaga errores de guardado distintos de una clave duplicada', async () => {
  const errorBase = Object.assign(new Error('Database unavailable'), {
    code: 'ECONNREFUSED',
  });
  const manager = {
    getRepository: () => ({
      findOneBy: async () => null,
      create: (datos) => datos,
      save: async () => { throw errorBase; },
    }),
  };

  await assert.rejects(
    registrarNotificacion({
      tipoEvento: 'PEDIDO_NUEVO',
      titulo: 'Nuevo pedido',
      resumen: 'Se recibió un pedido.',
      claveEvento: 'pedido:pedido-4:nuevo',
    }, manager),
    (error) => error === errorBase,
  );
});

test('pagina las notificaciones por fecha descendente', async () => {
  const { manager } = crearBaseEnMemoria();
  for (let indice = 1; indice <= 3; indice += 1) {
    await registrarNotificacion({
      tipoEvento: 'PEDIDO_NUEVO',
      titulo: `Pedido ${indice}`,
      resumen: `Resumen ${indice}`,
      claveEvento: `pedido-${indice}`,
    }, manager);
  }

  const primeraPagina = await listarNotificaciones(
    'admin-1',
    { pagina: 1, limite: 2 },
    manager,
  );
  const segundaPagina = await listarNotificaciones(
    'admin-1',
    { pagina: 2, limite: 2 },
    manager,
  );

  assert.deepEqual(
    primeraPagina.notificaciones.map((item) => item.id),
    ['notificacion-3', 'notificacion-2'],
  );
  assert.deepEqual(
    segundaPagina.notificaciones.map((item) => item.id),
    ['notificacion-1'],
  );
  assert.deepEqual(primeraPagina.paginacion, {
    pagina: 1,
    limite: 2,
    total: 3,
    paginas: 2,
  });
});

test('dos administradores leen la misma notificación de forma independiente', async () => {
  const { manager } = crearBaseEnMemoria();
  const primera = await registrarNotificacion({
    tipoEvento: 'PEDIDO_NUEVO',
    titulo: 'Pedido 1',
    resumen: 'Resumen 1',
    claveEvento: 'pedido-1',
  }, manager);
  await registrarNotificacion({
    tipoEvento: 'STOCK_BAJO',
    titulo: 'Stock bajo',
    resumen: 'Resumen 2',
    claveEvento: 'stock-1',
  }, manager);

  assert.equal(await contarNoLeidas('admin-1', manager), 2);
  assert.equal(await contarNoLeidas('admin-2', manager), 2);

  await marcarNotificacionLeida(primera.id, 'admin-1', manager);

  assert.equal(await contarNoLeidas('admin-1', manager), 1);
  assert.equal(await contarNoLeidas('admin-2', manager), 2);
  const listadoAdmin1 = await listarNotificaciones('admin-1', {}, manager);
  const listadoAdmin2 = await listarNotificaciones('admin-2', {}, manager);
  assert.equal(listadoAdmin1.notificaciones.find((item) => item.id === primera.id).leida, true);
  assert.equal(listadoAdmin2.notificaciones.find((item) => item.id === primera.id).leida, false);

  await marcarTodasLeidas('admin-2', manager);
  assert.equal(await contarNoLeidas('admin-2', manager), 0);
  assert.equal(await contarNoLeidas('admin-1', manager), 1);
});

test('rechaza parámetros de paginación inválidos con HTTP 400', async () => {
  const originales = AppDataSource.manager.query;
  let consultas = 0;
  AppDataSource.manager.query = async () => {
    consultas += 1;
    throw new Error('No debe consultar la base con parámetros inválidos.');
  };

  try {
    const casosInvalidos = [
      { pagina: '0' },
      { pagina: '-1' },
      { pagina: '1.5' },
      { pagina: '1e2' },
      { pagina: '9007199254740992' },
      { limite: '0' },
      { limite: '101' },
      { limite: '2.5' },
      { pagina: '90071992547411', limite: '100' },
      { pagina: ['1', '2'] },
    ];

    for (const query of casosInvalidos) {
      const res = respuestaFalsa();
      await listar({ query, usuario: { id: 'admin-1' } }, res);
      assert.equal(res.statusCode, 400, JSON.stringify(query));
    }

    assert.equal(consultas, 0);
  } finally {
    AppDataSource.manager.query = originales;
  }
});

test('un ID inexistente devuelve HTTP 404', async () => {
  const originales = AppDataSource.manager.query;
  AppDataSource.manager.query = async () => [];

  try {
    const res = respuestaFalsa();
    await marcarLeida({
      params: { id: 'notificacion-ausente' },
      usuario: { id: 'admin-1' },
    }, res);

    assert.equal(res.statusCode, 404);
    assert.match(res.body.error, /no encontrada/i);
  } finally {
    AppDataSource.manager.query = originales;
  }
});

test('un error de base de datos en el listado devuelve HTTP 500', async () => {
  const originales = AppDataSource.manager.query;
  const errorBase = new Error('Database unavailable');
  AppDataSource.manager.query = async () => { throw errorBase; };
  const originalConsoleError = console.error;
  console.error = () => {};

  try {
    const res = respuestaFalsa();
    await listar({
      query: { pagina: '1', limite: '20' },
      usuario: { id: 'admin-1' },
    }, res);

    assert.equal(res.statusCode, 500);
    assert.match(res.body.error, /no se pudieron obtener/i);
  } finally {
    AppDataSource.manager.query = originales;
    console.error = originalConsoleError;
  }
});

test('el controlador usa el administrador autenticado e ignora IDs del body', async () => {
  const originales = AppDataSource.manager.query;
  const consultas = [];
  AppDataSource.manager.query = async (sql, parametros = []) => {
    const consulta = sql.replace(/\s+/g, ' ').trim().toLowerCase();
    consultas.push({ consulta, parametros });
    if (consulta.startsWith('select id from notificacion where id =')) {
      return [{ id: 'notificacion-1' }];
    }
    if (consulta.startsWith('insert into notificacionlectura')) {
      return { affectedRows: 1 };
    }
    if (consulta.startsWith('select id, notificacionid')) {
      return [{
        id: 'lectura-1',
        notificacionId: parametros[0],
        administradorId: parametros[1],
        leidaEn: new Date(),
      }];
    }
    throw new Error(`Consulta inesperada: ${consulta}`);
  };

  try {
    const res = respuestaFalsa();
    await marcarLeida({
      params: { id: 'notificacion-1' },
      body: { administradorId: 'admin-ajeno' },
      usuario: { id: 'admin-autenticado' },
    }, res);

    const insercion = consultas.find((item) => item.consulta.startsWith('insert into'));
    assert.deepEqual(insercion.parametros, ['notificacion-1', 'admin-autenticado']);
    assert.equal(res.statusCode, 200);
  } finally {
    AppDataSource.manager.query = originales;
  }
});

test('las rutas de notificaciones rechazan a usuarios que no son administradores', async (t) => {
  const originalGetRepository = AppDataSource.getRepository;
  AppDataSource.getRepository = (nombre) => {
    assert.equal(nombre, 'usuario');
    return {
      findOne: async () => ({
        id: 'usuario-cliente',
        email: 'cliente@example.test',
        rol: 'CLIENTE',
        activo: true,
      }),
    };
  };

  const app = express();
  app.use('/api/notificaciones', notificacionRoutes);
  const server = app.listen(0, '127.0.0.1');
  t.after(() => {
    AppDataSource.getRepository = originalGetRepository;
    server.close();
  });

  await new Promise((resolve) => server.once('listening', resolve));
  const { port } = server.address();
  const token = jwt.sign(
    { id: 'usuario-cliente', rol: 'ADMIN' },
    JWT_SECRET,
    { algorithm: JWT_ALGORITHM },
  );
  const respuesta = await new Promise((resolve, reject) => {
    const request = http.get({
      hostname: '127.0.0.1',
      port,
      path: '/api/notificaciones/no-leidas/contador',
      headers: { Authorization: `Bearer ${token}` },
    }, (response) => {
      let contenido = '';
      response.setEncoding('utf8');
      response.on('data', (fragmento) => { contenido += fragmento; });
      response.on('end', () => resolve({
        statusCode: response.statusCode,
        body: JSON.parse(contenido),
      }));
    });
    request.on('error', reject);
  });

  assert.equal(respuesta.statusCode, 403);
  assert.match(respuesta.body.error, /administrador/i);
});

test('la migración crea las tablas y su down las elimina en orden reversible', async () => {
  const consultas = [];
  const queryRunner = {
    query: async (sql) => { consultas.push(sql); },
  };

  await migration.up(queryRunner);
  assert.match(consultas[0], /CREATE TABLE notificacion\s*\(/i);
  assert.match(consultas[1], /CREATE TABLE notificacionlectura\s*\(/i);
  assert.match(consultas[1], /UNIQUE KEY UQ_notificacionlectura_notificacion_administrador/i);
  assert.match(consultas[1], /FOREIGN KEY \(administradorId\) REFERENCES usuario\(id\)/i);

  consultas.length = 0;
  await migration.down(queryRunner);
  assert.match(consultas[0], /DROP TABLE IF EXISTS notificacionlectura/i);
  assert.match(consultas[1], /DROP TABLE IF EXISTS notificacion/i);
});
