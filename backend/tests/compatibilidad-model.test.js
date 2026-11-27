const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DataSource } = require('typeorm');
const entities = require('../src/entities');
const { AppDataSource } = require('../src/lib/data-source');
const {
  accesorios,
  componentesPC,
} = require('../src/controllers/catalogosInventario.controller');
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

async function buildMetadata() {
  const dataSource = new DataSource({
    type: 'mysql',
    database: 'graffiart_metadata_test',
    entities,
    synchronize: false,
  });
  await dataSource.buildMetadatas();
  return dataSource;
}

test('registra PosicionMontajeDiseno con sus columnas, restricciones y relaciones', async () => {
  const dataSource = await buildMetadata();
  const names = new Set(dataSource.entityMetadatas.map(({ name }) => name));
  assert.ok(names.has('PosicionMontajeDiseno'));

  const posicion = findMetadata(dataSource, 'PosicionMontajeDiseno');
  const id = posicion.findColumnWithPropertyName('id');
  assert.equal(id.isPrimary, true);
  assert.equal(id.length, '191');
  assert.equal(id.isGenerated, true);
  assert.equal(posicion.tableName, 'posicionmontajediseno');

  for (const [propertyName, length] of [
    ['disenoId', '191'],
    ['slotSvgId', '100'],
    ['nombre', '100'],
  ]) {
    const column = posicion.findColumnWithPropertyName(propertyName);
    assert.ok(column);
    assert.equal(column.length, length);
  }

  for (const propertyName of [
    'anchoMaxCm',
    'altoMaxCm',
    'profundidadMaxCm',
  ]) {
    const column = posicion.findColumnWithPropertyName(propertyName);
    assert.equal(column.type, 'decimal');
    assert.equal(column.precision, 6);
    assert.equal(column.scale, 1);
    assert.equal(column.isNullable, true);
  }

  assert.equal(posicion.findColumnWithPropertyName('cantidadMax').default, 1);
  assert.equal(posicion.findColumnWithPropertyName('activo').default, true);
  assert.equal(posicion.findColumnWithPropertyName('createdAt').precision, 3);
  assert.equal(posicion.findColumnWithPropertyName('updatedAt').precision, 3);

  assert.ok(
    posicion.indices.some(
      (index) =>
        index.isUnique &&
        index.name === 'UQ_posicionmontajediseno_diseno_slot' &&
        index.columns.map(({ propertyName }) => propertyName).join(',') ===
          'disenoId,slotSvgId',
    ),
  );
  assert.ok(
    posicion.checks.some(
      (check) => check.name === 'CK_posicionmontajediseno_categoria',
    ),
  );
  assert.ok(
    posicion.checks.some(
      (check) => check.name === 'CK_posicionmontajediseno_cantidad',
    ),
  );

  const diseno = assertRelation(
    dataSource,
    'PosicionMontajeDiseno',
    'diseno',
    'disenogabinete',
    'many-to-one',
  );
  assert.equal(diseno.onDelete, 'CASCADE');

  const accesorio = assertRelation(
    dataSource,
    'PosicionMontajeDiseno',
    'categoriaAccesorio',
    'CategoriaAccesorio',
    'many-to-one',
  );
  assert.equal(accesorio.isNullable, true);
  assert.equal(accesorio.onDelete, 'RESTRICT');

  const componente = assertRelation(
    dataSource,
    'PosicionMontajeDiseno',
    'categoriaComponente',
    'CategoriaComponente',
    'many-to-one',
  );
  assert.equal(componente.isNullable, true);
  assert.equal(componente.onDelete, 'RESTRICT');
});

test('los catálogos comerciales declaran dimensiones en centímetros', async () => {
  const dataSource = await buildMetadata();

  for (const name of ['Accesorio', 'ComponentePC']) {
    const metadata = findMetadata(dataSource, name);
    for (const propertyName of ['anchoCm', 'altoCm', 'profundidadCm']) {
      const column = metadata.findColumnWithPropertyName(propertyName);
      assert.equal(column.type, 'decimal');
      assert.equal(column.precision, 6);
      assert.equal(column.scale, 1);
      assert.equal(column.isNullable, true);
    }
  }

  assertRelation(
    dataSource,
    'CategoriaAccesorio',
    'posicionesMontaje',
    'PosicionMontajeDiseno',
    'one-to-many',
  );
  assertRelation(
    dataSource,
    'CategoriaComponente',
    'posicionesMontaje',
    'PosicionMontajeDiseno',
    'one-to-many',
  );
});

test('la relación de diseños referencia TamanoConfigurador.codigo', async () => {
  const dataSource = await buildMetadata();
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

test('la migración crea solo las dimensiones y posiciones de montaje del diseño', () => {
  const migration = fs.readFileSync(migrationPath, 'utf8');
  const up = migration.split('  async down')[0];

  assert.deepEqual(
    Array.from(
      up.matchAll(/CREATE TABLE\s+([a-z0-9_]+)/gi),
      (match) => match[1],
    ),
    ['posicionmontajediseno'],
  );
  for (const table of ['componentepc', 'accesorio']) {
    const alter = up.split(`ALTER TABLE ${table}`)[1]?.split('`')[0];
    assert.ok(alter, `Falta ALTER TABLE para ${table}.`);
    for (const column of ['anchoCm', 'altoCm', 'profundidadCm']) {
      assert.match(alter, new RegExp(`ADD COLUMN ${column} DECIMAL\\(6,1\\) DEFAULT NULL`));
    }
  }

  assert.match(up, /slotSvgId VARCHAR\(100\) NOT NULL/i);
  assert.match(up, /REFERENCES disenogabinete\(id\)\s+ON DELETE CASCADE/i);
  assert.match(up, /REFERENCES categoriaaccesorio\(id\)\s+ON DELETE RESTRICT/i);
  assert.match(up, /REFERENCES categoriacomponente\(id\)\s+ON DELETE RESTRICT/i);
  assert.match(up, /UNIQUE KEY UQ_posicionmontajediseno_diseno_slot \(disenoId, slotSvgId\)/i);
  assert.match(up, /CK_posicionmontajediseno_categoria CHECK/i);
  assert.match(up, /CK_posicionmontajediseno_cantidad\s+CHECK \(cantidadMax >= 1\)/i);
  assert.doesNotMatch(up, /INSERT INTO/i);

  const down = migration.split('  async down')[1];
  assert.equal((down.match(/DROP TABLE/gi) || []).length, 1);
  assert.match(down, /DROP TABLE posicionmontajediseno/i);
  for (const table of ['accesorio', 'componentepc']) {
    const alter = down.split(`ALTER TABLE ${table}`)[1]?.split('`')[0];
    for (const column of ['anchoCm', 'altoCm', 'profundidadCm']) {
      assert.match(alter, new RegExp(`DROP COLUMN ${column}`, 'i'));
    }
  }
});

test('el rollback simulado elimina solo la tabla y columnas de esta migración', async () => {
  const queries = [];
  await new CompatibilidadMigration().down({
    async query(sql) {
      queries.push(sql);
    },
  });

  assert.match(queries[0], /DROP TABLE posicionmontajediseno/i);
  assert.match(queries[1], /ALTER TABLE accesorio/i);
  assert.match(queries[2], /ALTER TABLE componentepc/i);
  assert.equal(queries.length, 3);
});

test('la API permite editar dimensiones opcionales de accesorios y componentes', async () => {
  const originalGetRepository = AppDataSource.getRepository;

  try {
    for (const [controller, entityName] of [
      [accesorios, 'Accesorio'],
      [componentesPC, 'ComponentePC'],
    ]) {
      let updated;
      AppDataSource.getRepository = (name) => {
        if (name === entityName) {
          return {
            async findOneBy() {
              return { id: 'articulo-1', categoriaId: 'categoria-1' };
            },
            async update(_where, data) {
              updated = data;
            },
            async findOne() {
              return {
                id: 'articulo-1',
                ...updated,
                anchoCm: updated.anchoCm == null ? updated.anchoCm : String(updated.anchoCm),
                altoCm: updated.altoCm == null ? updated.altoCm : String(updated.altoCm),
                profundidadCm:
                  updated.profundidadCm == null
                    ? updated.profundidadCm
                    : String(updated.profundidadCm),
              };
            },
          };
        }
        return {
          async findOneBy() {
            return { id: 'categoria-1', activo: true };
          },
        };
      };

      const response = {
        statusCode: 200,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(body) {
          this.body = body;
          return this;
        },
      };
      await controller.editar(
        {
          params: { id: 'articulo-1' },
          body: { anchoCm: '12.3', altoCm: 0, profundidadCm: null },
        },
        response,
      );
      assert.equal(response.statusCode, 200);
      assert.deepEqual(
        {
          anchoCm: response.body.anchoCm,
          altoCm: response.body.altoCm,
          profundidadCm: response.body.profundidadCm,
        },
        { anchoCm: 12.3, altoCm: 0, profundidadCm: null },
      );
    }
  } finally {
    AppDataSource.getRepository = originalGetRepository;
  }

  const response = {
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
  await accesorios.editar(
    { params: { id: 'articulo-1' }, body: { anchoCm: -1 } },
    response,
  );
  assert.equal(response.statusCode, 400);
});

test('la API guarda y devuelve dimensiones al crear accesorios y componentes', async () => {
  const originalGetRepository = AppDataSource.getRepository;
  const originalTransaction = AppDataSource.transaction;

  try {
    for (const [controller, entityName] of [
      [accesorios, 'Accesorio'],
      [componentesPC, 'ComponentePC'],
    ]) {
      let savedArticle;
      const articleRepository = {
        create(data) {
          return data;
        },
        async save(data) {
          savedArticle = { id: 'articulo-1', ...data };
          return savedArticle;
        },
        async findOne() {
          return {
            ...savedArticle,
            anchoCm:
              savedArticle.anchoCm == null
                ? savedArticle.anchoCm
                : String(savedArticle.anchoCm),
            altoCm:
              savedArticle.altoCm == null
                ? savedArticle.altoCm
                : String(savedArticle.altoCm),
            profundidadCm:
              savedArticle.profundidadCm == null
                ? savedArticle.profundidadCm
                : String(savedArticle.profundidadCm),
          };
        },
      };
      const categoryRepository = {
        async findOneBy() {
          return { id: 'categoria-1', activo: true };
        },
      };

      AppDataSource.getRepository = (name) =>
        name === entityName ? articleRepository : categoryRepository;
      AppDataSource.transaction = async (callback) =>
        callback({
          getRepository: (name) =>
            name === entityName ? articleRepository : categoryRepository,
        });

      const response = {
        statusCode: 200,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(body) {
          this.body = body;
          return this;
        },
      };
      await controller.crear(
        {
          body: {
            nombre: 'Producto con dimensiones',
            categoriaId: 'categoria-1',
            costoUnitario: 5,
            precioVenta: 8,
            anchoCm: '10.1',
            altoCm: 0,
            profundidadCm: '',
          },
        },
        response,
      );

      assert.equal(response.statusCode, 201);
      assert.deepEqual(
        {
          anchoCm: response.body.anchoCm,
          altoCm: response.body.altoCm,
          profundidadCm: response.body.profundidadCm,
        },
        { anchoCm: 10.1, altoCm: 0, profundidadCm: null },
      );
    }
  } finally {
    AppDataSource.getRepository = originalGetRepository;
    AppDataSource.transaction = originalTransaction;
  }
});
