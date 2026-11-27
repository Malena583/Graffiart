const { DataSource } = require('typeorm');
const entities = require('../src/entities');

const REQUIRED_DATABASE_PREFIX = 'graffiart_test_';

function readMysqlTestConfig() {
  const connectionUrl = process.env.MYSQL_TEST_DATABASE_URL;
  const confirmedDatabase = process.env.MYSQL_TEST_DATABASE_CONFIRM;

  if (!connectionUrl) {
    throw new Error('MYSQL_TEST_DATABASE_URL es obligatorio.');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(connectionUrl);
  } catch {
    throw new Error('MYSQL_TEST_DATABASE_URL no es una URL válida.');
  }

  if (parsedUrl.protocol !== 'mysql:') {
    throw new Error('MYSQL_TEST_DATABASE_URL debe usar el protocolo mysql:.');
  }
  if (!parsedUrl.hostname || !parsedUrl.username || !parsedUrl.password) {
    throw new Error('La URL de prueba debe especificar host y credenciales propios.');
  }

  let databaseUser;
  let databaseName;
  try {
    databaseUser = decodeURIComponent(parsedUrl.username);
    databaseName = decodeURIComponent(parsedUrl.pathname.replace(/^\/+/, ''));
  } catch {
    throw new Error('La URL de prueba contiene un usuario o base inválidos.');
  }

  if (
    !databaseName ||
    databaseName.length > 64 ||
    databaseName.toLowerCase() === 'graffiart_new' ||
    !new RegExp(`^${REQUIRED_DATABASE_PREFIX}[a-z0-9][a-z0-9_]*$`, 'i')
      .test(databaseName)
  ) {
    throw new Error(
      `La base debe ser exclusiva de pruebas y comenzar con ${REQUIRED_DATABASE_PREFIX}.`,
    );
  }
  if (
    databaseUser.length > 32 ||
    !new RegExp(`^${REQUIRED_DATABASE_PREFIX}[a-z0-9][a-z0-9_]*$`, 'i')
      .test(databaseUser)
  ) {
    throw new Error(
      `El usuario MySQL debe ser exclusivo de pruebas y comenzar con ${REQUIRED_DATABASE_PREFIX}.`,
    );
  }
  if (confirmedDatabase !== databaseName) {
    throw new Error(
      'MYSQL_TEST_DATABASE_CONFIRM debe coincidir exactamente con la base indicada en la URL.',
    );
  }

  return { connectionUrl, databaseName };
}

function createMysqlTestDataSource() {
  const { connectionUrl } = readMysqlTestConfig();

  return new DataSource({
    type: 'mysql',
    url: connectionUrl,
    entities,
    migrations: [],
    migrationsRun: false,
    synchronize: false,
    timezone: 'Z',
    logging: false,
  });
}

async function assertSelectedDatabase(dataSource, expectedDatabase) {
  const [row] = await dataSource.query('SELECT DATABASE() AS databaseName');
  if (!row || String(row.databaseName) !== expectedDatabase) {
    throw new Error('La conexión no seleccionó la base de pruebas confirmada.');
  }
}

async function listTableNames(dataSource) {
  const rows = await dataSource.query('SHOW TABLES');
  return rows.map((row) => String(Object.values(row)[0])).sort();
}

async function assertTableNames(dataSource, expectedNames) {
  const actualNames = await listTableNames(dataSource);
  const expected = [...expectedNames].sort();
  if (JSON.stringify(actualNames) !== JSON.stringify(expected)) {
    throw new Error(
      `Esquema de pruebas inesperado. Tablas detectadas: ${actualNames.join(', ') || '(ninguna)'}.`,
    );
  }
}

module.exports = {
  readMysqlTestConfig,
  createMysqlTestDataSource,
  assertSelectedDatabase,
  listTableNames,
  assertTableNames,
};
