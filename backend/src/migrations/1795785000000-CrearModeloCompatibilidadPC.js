const tiposComponenteIniciales = [
  ['00000000-0000-4000-8000-000000000001', 'CPU', 'Procesador'],
  ['00000000-0000-4000-8000-000000000002', 'MOTHERBOARD', 'Motherboard'],
  ['00000000-0000-4000-8000-000000000003', 'RAM', 'Memoria RAM'],
  ['00000000-0000-4000-8000-000000000004', 'GPU', 'Placa de video'],
  ['00000000-0000-4000-8000-000000000005', 'PSU', 'Fuente'],
  ['00000000-0000-4000-8000-000000000006', 'STORAGE', 'Almacenamiento'],
  ['00000000-0000-4000-8000-000000000007', 'AIR_COOLER', 'Refrigeración por aire'],
  ['00000000-0000-4000-8000-000000000008', 'LIQUID_COOLER', 'Refrigeración líquida'],
  ['00000000-0000-4000-8000-000000000009', 'FAN', 'Ventilador'],
];

const filas = (result) => (Array.isArray(result) ? result : []);
const cantidadFilas = (result) => {
  const [row] = filas(result);
  return Number(row && row.total);
};
const valoresInicialesSQL = tiposComponenteIniciales
  .map(
    ([id, codigo, nombre]) =>
      `('${id}', '${codigo}', '${nombre}', NULL, 1)`,
  )
  .join(',\n        ');
const clavesInicialesSQL = tiposComponenteIniciales
  .map(
    ([id, codigo, nombre]) =>
      `('${id}', '${codigo}', '${nombre}', 1)`,
  )
  .join(',\n        ');

module.exports = class CrearModeloCompatibilidadPC1795785000000 {
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE tipocomponente (
        id VARCHAR(191) NOT NULL,
        codigo VARCHAR(40) NOT NULL,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT DEFAULT NULL,
        activo TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_tipocomponente_codigo (codigo)
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      INSERT INTO tipocomponente
        (id, codigo, nombre, descripcion, activo)
      VALUES ${valoresInicialesSQL}
    `);

    await queryRunner.query(`
      ALTER TABLE componentepc
        ADD COLUMN tipoComponenteId VARCHAR(191) DEFAULT NULL,
        ADD COLUMN versionEspecificaciones SMALLINT UNSIGNED NOT NULL DEFAULT 1,
        ADD COLUMN unidadesPorPaquete INT UNSIGNED NOT NULL DEFAULT 1,
        ADD KEY IDX_componentepc_tipoComponenteId (tipoComponenteId),
        ADD CONSTRAINT CK_componentepc_versionEspecificaciones
          CHECK (versionEspecificaciones > 0),
        ADD CONSTRAINT CK_componentepc_unidadesPorPaquete
          CHECK (unidadesPorPaquete > 0),
        ADD CONSTRAINT FK_componentepc_tipoComponente
          FOREIGN KEY (tipoComponenteId) REFERENCES tipocomponente(id)
          ON DELETE RESTRICT
    `);

    await queryRunner.query(`
      CREATE TABLE perfiltecnicogabinete (
        gabineteId VARCHAR(191) NOT NULL,
        altoInteriorMm INT UNSIGNED DEFAULT NULL,
        anchoInteriorMm INT UNSIGNED DEFAULT NULL,
        profundidadInteriorMm INT UNSIGNED DEFAULT NULL,
        gpuLongitudMaxMm INT UNSIGNED DEFAULT NULL,
        gpuAlturaMaxMm INT UNSIGNED DEFAULT NULL,
        gpuGrosorMaxSlots DECIMAL(5,2) UNSIGNED DEFAULT NULL,
        coolerAlturaMaxMm INT UNSIGNED DEFAULT NULL,
        fuenteLongitudMaxMm INT UNSIGNED DEFAULT NULL,
        revisionTecnica VARCHAR(50) DEFAULT NULL,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (gabineteId),
        CONSTRAINT FK_perfiltecnicogabinete_gabinete
          FOREIGN KEY (gabineteId) REFERENCES gabinete(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE gabineteformatomotherboard (
        gabineteId VARCHAR(191) NOT NULL,
        formatoCode VARCHAR(30) NOT NULL,
        PRIMARY KEY (gabineteId, formatoCode),
        KEY IDX_gabineteformatomotherboard_formato (formatoCode),
        CONSTRAINT FK_gabineteformatomotherboard_gabinete
          FOREIGN KEY (gabineteId) REFERENCES gabinete(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE gabineteformatofuente (
        gabineteId VARCHAR(191) NOT NULL,
        formatoCode VARCHAR(30) NOT NULL,
        PRIMARY KEY (gabineteId, formatoCode),
        KEY IDX_gabineteformatofuente_formato (formatoCode),
        CONSTRAINT FK_gabineteformatofuente_gabinete
          FOREIGN KEY (gabineteId) REFERENCES gabinete(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE posicionmontajegabinete (
        id VARCHAR(191) NOT NULL,
        gabineteId VARCHAR(191) NOT NULL,
        nombre VARCHAR(150) NOT NULL,
        ubicacion ENUM(
          'FRONTAL',
          'SUPERIOR',
          'TRASERA',
          'LATERAL',
          'INTERIOR'
        ) NOT NULL,
        tipoElemento ENUM('COMPONENTE', 'ACCESORIO') NOT NULL,
        tipoComponenteId VARCHAR(191) DEFAULT NULL,
        categoriaAccesorioId VARCHAR(191) DEFAULT NULL,
        medidaMontaje VARCHAR(50) DEFAULT NULL,
        cantidadMaxima INT UNSIGNED NOT NULL,
        slotSvgId VARCHAR(191) NOT NULL,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        KEY IDX_posicionmontajegabinete_gabinete (gabineteId),
        KEY IDX_posicionmontajegabinete_tipoComponente (tipoComponenteId),
        KEY IDX_posicionmontajegabinete_categoriaAccesorio (categoriaAccesorioId),
        CONSTRAINT CK_posicionmontajegabinete_elemento CHECK (
          (tipoElemento = 'COMPONENTE' AND tipoComponenteId IS NOT NULL AND categoriaAccesorioId IS NULL) OR
          (tipoElemento = 'ACCESORIO' AND categoriaAccesorioId IS NOT NULL AND tipoComponenteId IS NULL)
        ),
        CONSTRAINT CK_posicionmontajegabinete_cantidad
          CHECK (cantidadMaxima > 0),
        CONSTRAINT FK_posicionmontajegabinete_gabinete
          FOREIGN KEY (gabineteId) REFERENCES gabinete(id)
          ON DELETE CASCADE,
        CONSTRAINT FK_posicionmontajegabinete_tipoComponente
          FOREIGN KEY (tipoComponenteId) REFERENCES tipocomponente(id)
          ON DELETE RESTRICT,
        CONSTRAINT FK_posicionmontajegabinete_categoriaAccesorio
          FOREIGN KEY (categoriaAccesorioId) REFERENCES categoriaaccesorio(id)
          ON DELETE RESTRICT
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE equipamientofabricagabinete (
        id VARCHAR(191) NOT NULL,
        gabineteId VARCHAR(191) NOT NULL,
        tipoComponenteId VARCHAR(191) NOT NULL,
        componentePCId VARCHAR(191) DEFAULT NULL,
        posicionMontajeId VARCHAR(191) DEFAULT NULL,
        nombreSnapshot VARCHAR(150) NOT NULL,
        marcaSnapshot VARCHAR(150) DEFAULT NULL,
        modeloSnapshot VARCHAR(150) DEFAULT NULL,
        especificacionesSnapshot JSON NOT NULL,
        cantidadFisica INT UNSIGNED NOT NULL,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        KEY IDX_equipamientofabrica_gabinete (gabineteId),
        KEY IDX_equipamientofabrica_tipo (tipoComponenteId),
        KEY IDX_equipamientofabrica_componente (componentePCId),
        KEY IDX_equipamientofabrica_posicion (posicionMontajeId),
        CONSTRAINT CK_equipamientofabrica_cantidad
          CHECK (cantidadFisica > 0),
        CONSTRAINT FK_equipamientofabrica_gabinete
          FOREIGN KEY (gabineteId) REFERENCES gabinete(id)
          ON DELETE CASCADE,
        CONSTRAINT FK_equipamientofabrica_tipo
          FOREIGN KEY (tipoComponenteId) REFERENCES tipocomponente(id)
          ON DELETE RESTRICT,
        CONSTRAINT FK_equipamientofabrica_componente
          FOREIGN KEY (componentePCId) REFERENCES componentepc(id)
          ON DELETE SET NULL,
        CONSTRAINT FK_equipamientofabrica_posicion
          FOREIGN KEY (posicionMontajeId) REFERENCES posicionmontajegabinete(id)
          ON DELETE SET NULL
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  async down(queryRunner) {
    const tablasConDatos = [
      'equipamientofabricagabinete',
      'posicionmontajegabinete',
      'gabineteformatofuente',
      'gabineteformatomotherboard',
      'perfiltecnicogabinete',
    ];

    for (const tabla of tablasConDatos) {
      const result = await queryRunner.query(
        `SELECT COUNT(*) AS total FROM \`${tabla}\``,
      );
      if (cantidadFilas(result) > 0) {
        throw new Error(
          `No se puede revertir la migración: ${tabla} contiene datos.`,
        );
      }
    }

    const tiposModificados = await queryRunner.query(`
      SELECT COUNT(*) AS total
      FROM tipocomponente
      WHERE descripcion IS NOT NULL
        OR (id, codigo, nombre, activo) NOT IN (${clavesInicialesSQL})
    `);
    if (cantidadFilas(tiposModificados) > 0) {
      throw new Error(
        'No se puede revertir la migración: tipocomponente contiene datos personalizados o modificados.',
      );
    }

    const componentesClasificados = await queryRunner.query(`
      SELECT COUNT(*) AS total
      FROM componentepc
      WHERE tipoComponenteId IS NOT NULL
        OR versionEspecificaciones <> 1
        OR unidadesPorPaquete <> 1
    `);
    if (cantidadFilas(componentesClasificados) > 0) {
      throw new Error(
        'No se puede revertir la migración: componentepc contiene datos nuevos.',
      );
    }

    await queryRunner.query('DROP TABLE equipamientofabricagabinete');
    await queryRunner.query('DROP TABLE posicionmontajegabinete');
    await queryRunner.query('DROP TABLE gabineteformatofuente');
    await queryRunner.query('DROP TABLE gabineteformatomotherboard');
    await queryRunner.query('DROP TABLE perfiltecnicogabinete');

    await queryRunner.query(`
      ALTER TABLE componentepc
        DROP FOREIGN KEY FK_componentepc_tipoComponente,
        DROP INDEX IDX_componentepc_tipoComponenteId,
        DROP CHECK CK_componentepc_versionEspecificaciones,
        DROP CHECK CK_componentepc_unidadesPorPaquete,
        DROP COLUMN tipoComponenteId,
        DROP COLUMN versionEspecificaciones,
        DROP COLUMN unidadesPorPaquete
    `);
    await queryRunner.query('DROP TABLE tipocomponente');
  }
};
