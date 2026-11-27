module.exports = class CrearModeloCompatibilidadPC1795785000000 {
  async up(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE componentepc
        ADD COLUMN anchoCm DECIMAL(6,1) DEFAULT NULL,
        ADD COLUMN altoCm DECIMAL(6,1) DEFAULT NULL,
        ADD COLUMN profundidadCm DECIMAL(6,1) DEFAULT NULL
    `);

    await queryRunner.query(`
      ALTER TABLE accesorio
        ADD COLUMN anchoCm DECIMAL(6,1) DEFAULT NULL,
        ADD COLUMN altoCm DECIMAL(6,1) DEFAULT NULL,
        ADD COLUMN profundidadCm DECIMAL(6,1) DEFAULT NULL
    `);

    await queryRunner.query(`
      CREATE TABLE posicionmontajediseno (
        id VARCHAR(191) NOT NULL,
        disenoId VARCHAR(191) NOT NULL,
        slotSvgId VARCHAR(100) NOT NULL,
        nombre VARCHAR(100) NOT NULL,
        categoriaAccesorioId VARCHAR(191) DEFAULT NULL,
        categoriaComponenteId VARCHAR(191) DEFAULT NULL,
        anchoMaxCm DECIMAL(6,1) DEFAULT NULL,
        altoMaxCm DECIMAL(6,1) DEFAULT NULL,
        profundidadMaxCm DECIMAL(6,1) DEFAULT NULL,
        cantidadMax INT NOT NULL DEFAULT 1,
        activo TINYINT(1) NOT NULL DEFAULT 1,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
          ON UPDATE CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_posicionmontajediseno_diseno_slot (disenoId, slotSvgId),
        KEY IDX_posicionmontajediseno_categoriaAccesorioId (categoriaAccesorioId),
        KEY IDX_posicionmontajediseno_categoriaComponenteId (categoriaComponenteId),
        CONSTRAINT CK_posicionmontajediseno_categoria CHECK (
          (categoriaAccesorioId IS NOT NULL AND categoriaComponenteId IS NULL) OR
          (categoriaAccesorioId IS NULL AND categoriaComponenteId IS NOT NULL)
        ),
        CONSTRAINT CK_posicionmontajediseno_cantidad
          CHECK (cantidadMax >= 1),
        CONSTRAINT FK_posicionmontajediseno_diseno
          FOREIGN KEY (disenoId) REFERENCES disenogabinete(id)
          ON DELETE CASCADE,
        CONSTRAINT FK_posicionmontajediseno_categoriaAccesorio
          FOREIGN KEY (categoriaAccesorioId) REFERENCES categoriaaccesorio(id)
          ON DELETE RESTRICT,
        CONSTRAINT FK_posicionmontajediseno_categoriaComponente
          FOREIGN KEY (categoriaComponenteId) REFERENCES categoriacomponente(id)
          ON DELETE RESTRICT
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  async down(queryRunner) {
    await queryRunner.query('DROP TABLE posicionmontajediseno');

    await queryRunner.query(`
      ALTER TABLE accesorio
        DROP COLUMN anchoCm,
        DROP COLUMN altoCm,
        DROP COLUMN profundidadCm
    `);

    await queryRunner.query(`
      ALTER TABLE componentepc
        DROP COLUMN anchoCm,
        DROP COLUMN altoCm,
        DROP COLUMN profundidadCm
    `);
  }
};
