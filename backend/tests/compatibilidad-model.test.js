const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DataSource } = require('typeorm');
const entities = require('../src/entities');
const CompatibilidadMigration = require('../src/migrations/1795785000000-CrearModeloCompatibilidadPC');

const migrationPath = path.join(
  __dirname,
  '..',
  'src',
  'migrations',
  '1795785000000-CrearModeloCompatibilidadPC.js',
);

function findMetadata(dataSource, name) {
  const metadata = dataSource.entityMetadatas.find((entity) => entity.name === name);
  assert.ok(metadata, `No se registró la entidad ${name}.`);
  return metadata;
}

function assertRelation(dataSource, sourceName, propertyName, targetName, type) {
  const relation = findMetadata(dataSource, sourceName).relations.find(
    (item) => item.propertyName === propertyName,
  );
  assert.ok(relation, `Falta la relación ${sourceName}.${propertyName}.`);
  assert.equal(relation.inverseEntityMetadata.name, targetName);
  assert.equal(relation.relationType, type);
  return relation;
}

test('registra solo las entidades conservadas y construye metadatos TypeORM sin conexión', async () => {
  const dataSource = new DataSource({
    type: 'mysql',
    database: 'graffiart_metadata_test',
    entities,
    synchronize: false,
  });

  await dataSource.buildMetadatas();

  const entityNames = new Set(dataSource.entityMetadatas.map(({ name }) => name));
  const retained = [
    'TipoComponente',
    'PerfilTecnicoGabinete',
    'GabineteFormatoMotherboard',
    'GabineteFormatoFuente',
    'PosicionMontajeGabinete',
    'EquipamientoFabricaGabinete',
  ];
  const removed = [
    'SoporteCpuMotherboard',
    'RecursoFisicoGabinete',
    'CapacidadPosicionGabinete',
    'ReglaConflictoFisicoGabinete',
    'AsignacionFabricaGabinete',
    'PoliticaPotencia',
  ];

  for (const name of retained) {
    assert.ok(entityNames.has(name), `No se registró ${name}.`);
  }
  for (const name of removed) {
    assert.ok(!entityNames.has(name), `La entidad obsoleta ${name} sigue registrada.`);
  }

  const tipoComponente = findMetadata(dataSource, 'TipoComponente');
  assert.ok(
    tipoComponente.indices.some(
      (index) => index.isUnique && index.name === 'UQ_tipocomponente_codigo',
    ),
  );
  assertRelation(
    dataSource,
    'TipoComponente',
    'posicionesMontaje',
    'PosicionMontajeGabinete',
    'one-to-many',
  );
  assertRelation(
    dataSource,
    'TipoComponente',
    'equipamientosFabrica',
    'EquipamientoFabricaGabinete',
    'one-to-many',
  );

  assertRelation(
    dataSource,
    'PerfilTecnicoGabinete',
    'gabinete',
    'gabinete',
    'one-to-one',
  );
  assertRelation(
    dataSource,
    'GabineteFormatoMotherboard',
    'gabinete',
    'gabinete',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'GabineteFormatoFuente',
    'gabinete',
    'gabinete',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'PosicionMontajeGabinete',
    'gabinete',
    'gabinete',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'PosicionMontajeGabinete',
    'tipoComponente',
    'TipoComponente',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'PosicionMontajeGabinete',
    'categoriaAccesorio',
    'CategoriaAccesorio',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'CategoriaAccesorio',
    'posicionesMontaje',
    'PosicionMontajeGabinete',
    'one-to-many',
  );

  const posicion = findMetadata(dataSource, 'PosicionMontajeGabinete');
  assert.deepEqual(
    posicion.findColumnWithPropertyName('ubicacion').enum,
    ['FRONTAL', 'SUPERIOR', 'TRASERA', 'LATERAL', 'INTERIOR'],
  );
  assert.deepEqual(
    posicion.findColumnWithPropertyName('tipoElemento').enum,
    ['COMPONENTE', 'ACCESORIO'],
  );
  assert.equal(posicion.findColumnWithPropertyName('tipoComponenteId').isNullable, true);
  assert.equal(
    posicion.findColumnWithPropertyName('categoriaAccesorioId').isNullable,
    true,
  );
  for (const propertyName of [
    'nombre',
    'medidaMontaje',
    'cantidadMaxima',
    'slotSvgId',
  ]) {
    assert.ok(posicion.findColumnWithPropertyName(propertyName));
  }
  assert.ok(
    posicion.checks.some(
      (check) => check.name === 'CK_posicionmontajegabinete_elemento',
    ),
  );

  const equipamiento = findMetadata(dataSource, 'EquipamientoFabricaGabinete');
  assert.equal(
    equipamiento.findColumnWithPropertyName('posicionMontajeId').isNullable,
    true,
  );
  assertRelation(
    dataSource,
    'EquipamientoFabricaGabinete',
    'posicionMontaje',
    'PosicionMontajeGabinete',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'EquipamientoFabricaGabinete',
    'tipoComponente',
    'TipoComponente',
    'many-to-one',
  );
  assertRelation(
    dataSource,
    'EquipamientoFabricaGabinete',
    'componentePC',
    'ComponentePC',
    'many-to-one',
  );

  const gabinete = findMetadata(dataSource, 'gabinete');
  assert.ok(!gabinete.relations.some((relation) => relation.propertyName === 'recursosFisicos'));
  const componentePC = findMetadata(dataSource, 'ComponentePC');
  assert.ok(
    !componentePC.relations.some((relation) =>
      ['soportesComoCpu', 'soportesComoMotherboard'].includes(relation.propertyName),
    ),
  );
});

test('la relación de diseños referencia TamanoConfigurador.codigo', async () => {
  const dataSource = new DataSource({
    type: 'mysql',
    database: 'graffiart_metadata_test',
    entities,
    synchronize: false,
  });

  await dataSource.buildMetadatas();

  const relation = assertRelation(
    dataSource,
    'disenogabinete',
    'tamanos',
    'tamanoconfigurador',
    'many-to-many',
  );
  assert.equal(relation.joinColumns[0].referencedColumn.propertyName, 'id');
  assert.equal(relation.inverseJoinColumns[0].referencedColumn.propertyName, 'codigo');
});

test('la migración crea solo el modelo simplificado y protege datos al revertir', () => {
  const migration = fs.readFileSync(migrationPath, 'utf8');
  const up = migration.split('  async down')[0];
  const createdTables = Array.from(
    up.matchAll(/CREATE TABLE\s+([a-z0-9_]+)/gi),
    (match) => match[1],
  );

  assert.deepEqual(createdTables, [
    'tipocomponente',
    'perfiltecnicogabinete',
    'gabineteformatomotherboard',
    'gabineteformatofuente',
    'posicionmontajegabinete',
    'equipamientofabricagabinete',
  ]);
  assert.match(up, /ALTER TABLE componentepc/i);
  assert.match(up, /ADD COLUMN tipoComponenteId VARCHAR\(191\) DEFAULT NULL/i);
  assert.match(up, /ADD COLUMN versionEspecificaciones/i);
  assert.match(up, /ADD COLUMN unidadesPorPaquete/i);
  assert.match(up, /INSERT INTO tipocomponente/i);
  assert.match(up, /categoriaAccesorioId VARCHAR\(191\) DEFAULT NULL/i);
  assert.match(up, /slotSvgId VARCHAR\(191\) NOT NULL/i);
  assert.match(up, /posicionMontajeId VARCHAR\(191\) DEFAULT NULL/i);
  assert.match(up, /FK_posicionmontajegabinete_categoriaAccesorio/i);
  assert.match(up, /FK_equipamientofabrica_posicion/i);
  assert.doesNotMatch(up, /SoporteCpuMotherboard|RecursoFisicoGabinete|PoliticaPotencia/i);
  assert.doesNotMatch(up, /UPDATE\s+componentepc/i);

  const down = migration.split('  async down')[1];
  const droppedTables = Array.from(
    down.matchAll(/DROP TABLE\s+([a-z0-9_]+)/gi),
    (match) => match[1],
  );
  assert.deepEqual(droppedTables, [
    'equipamientofabricagabinete',
    'posicionmontajegabinete',
    'gabineteformatofuente',
    'gabineteformatomotherboard',
    'perfiltecnicogabinete',
    'tipocomponente',
  ]);
  assert.match(down, /contiene datos/);
  assert.match(down, /DROP COLUMN tipoComponenteId/i);
});

test('el rollback simulado elimina solo objetos propios cuando no hay datos nuevos', async () => {
  const queries = [];
  const queryRunner = {
    async query(sql) {
      queries.push(sql);
      return /SELECT COUNT\(\*\)/i.test(sql) ? [{ total: 0 }] : [];
    },
  };

  await new CompatibilidadMigration().down(queryRunner);

  assert.deepEqual(
    queries
      .filter((sql) => /DROP TABLE/i.test(sql))
      .map((sql) => sql.match(/DROP TABLE\s+([a-z0-9_]+)/i)[1]),
    [
      'equipamientofabricagabinete',
      'posicionmontajegabinete',
      'gabineteformatofuente',
      'gabineteformatomotherboard',
      'perfiltecnicogabinete',
      'tipocomponente',
    ],
  );
  assert.ok(queries.some((sql) => /DROP COLUMN unidadesPorPaquete/i.test(sql)));
});

test('el rollback se detiene antes de borrar tablas con datos', async () => {
  const queries = [];
  const queryRunner = {
    async query(sql) {
      queries.push(sql);
      return [{ total: 1 }];
    },
  };

  await assert.rejects(
    new CompatibilidadMigration().down(queryRunner),
    /equipamientofabricagabinete contiene datos/,
  );
  assert.equal(queries.length, 1);
  assert.ok(!queries.some((sql) => /DROP TABLE|DROP COLUMN/i.test(sql)));
});
