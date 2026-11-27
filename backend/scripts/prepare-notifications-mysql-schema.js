const Migration = require('../src/migrations/1795700000000-CrearNotificaciones');
const {
  readMysqlTestConfig,
  createMysqlTestDataSource,
  assertSelectedDatabase,
  assertTableNames,
} = require('../tests-support/mysql-test-data-source');

const EXPECTED_TABLES = ['notificacion', 'notificacionlectura', 'usuario'];

async function prepareSchema() {
  const { databaseName } = readMysqlTestConfig();
  const dataSource = createMysqlTestDataSource();
  let queryRunner;

  try {
    await dataSource.initialize();
    await assertSelectedDatabase(dataSource, databaseName);
    await assertTableNames(dataSource, []);

    queryRunner = dataSource.createQueryRunner();
    await queryRunner.connect();
    await assertSelectedDatabase(queryRunner, databaseName);
    await queryRunner.query(`
      CREATE TABLE usuario (
        id VARCHAR(191) NOT NULL,
        PRIMARY KEY (id)
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await new Migration().up(queryRunner);
    await assertTableNames(dataSource, EXPECTED_TABLES);
    console.log(`Esquema de notificaciones preparado en ${databaseName}.`);
  } finally {
    if (queryRunner) await queryRunner.release();
    if (dataSource.isInitialized) await dataSource.destroy();
  }
}

prepareSchema().catch((error) => {
  console.error(`No se preparó el esquema de pruebas: ${error.message}`);
  process.exitCode = 1;
});
