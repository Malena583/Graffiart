module.exports = class CrearCatalogosComerciales1795781640000 {
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE categoriaaccesorio (
        id VARCHAR(191) NOT NULL,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT DEFAULT NULL,
        activo TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_categoriaaccesorio_nombre (nombre)
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE accesorio (
        id VARCHAR(191) NOT NULL,
        nombre VARCHAR(150) NOT NULL,
        descripcion TEXT DEFAULT NULL,
        categoriaId VARCHAR(191) NOT NULL,
        costoUnitario DECIMAL(10,2) NOT NULL,
        precioVenta DECIMAL(10,2) NOT NULL,
        stockActual INT NOT NULL DEFAULT 0,
        stockMinimo INT NOT NULL DEFAULT 0,
        activo TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        KEY IDX_accesorio_categoriaId (categoriaId),
        CONSTRAINT FK_accesorio_categoria
          FOREIGN KEY (categoriaId) REFERENCES categoriaaccesorio(id)
          ON DELETE RESTRICT
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE categoriacomponente (
        id VARCHAR(191) NOT NULL,
        nombre VARCHAR(100) NOT NULL,
        descripcion TEXT DEFAULT NULL,
        activo TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_categoriacomponente_nombre (nombre)
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE componentepc (
        id VARCHAR(191) NOT NULL,
        nombre VARCHAR(150) NOT NULL,
        descripcion TEXT DEFAULT NULL,
        categoriaId VARCHAR(191) NOT NULL,
        costoUnitario DECIMAL(10,2) NOT NULL,
        precioVenta DECIMAL(10,2) NOT NULL,
        stockActual INT NOT NULL DEFAULT 0,
        stockMinimo INT NOT NULL DEFAULT 0,
        marca VARCHAR(150) DEFAULT NULL,
        modelo VARCHAR(150) DEFAULT NULL,
        especificaciones JSON DEFAULT NULL,
        activo TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        KEY IDX_componentepc_categoriaId (categoriaId),
        CONSTRAINT FK_componentepc_categoria
          FOREIGN KEY (categoriaId) REFERENCES categoriacomponente(id)
          ON DELETE RESTRICT
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      ALTER TABLE inventariomovimiento
        ADD COLUMN accesorioId VARCHAR(191) DEFAULT NULL,
        ADD COLUMN componentePCId VARCHAR(191) DEFAULT NULL,
        ADD KEY IDX_inventariomovimiento_accesorioId (accesorioId),
        ADD KEY IDX_inventariomovimiento_componentePCId (componentePCId),
        ADD CONSTRAINT FK_inventariomovimiento_accesorio
          FOREIGN KEY (accesorioId) REFERENCES accesorio(id)
          ON DELETE RESTRICT,
        ADD CONSTRAINT FK_inventariomovimiento_componentePC
          FOREIGN KEY (componentePCId) REFERENCES componentepc(id)
          ON DELETE RESTRICT
    `);
  }

  async down(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE inventariomovimiento
        DROP FOREIGN KEY FK_inventariomovimiento_accesorio,
        DROP FOREIGN KEY FK_inventariomovimiento_componentePC,
        DROP INDEX IDX_inventariomovimiento_accesorioId,
        DROP INDEX IDX_inventariomovimiento_componentePCId,
        DROP COLUMN accesorioId,
        DROP COLUMN componentePCId
    `);

    await queryRunner.query('DROP TABLE componentepc');
    await queryRunner.query('DROP TABLE categoriacomponente');
    await queryRunner.query('DROP TABLE accesorio');
    await queryRunner.query('DROP TABLE categoriaaccesorio');
  }
};
