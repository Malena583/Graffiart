module.exports = class MigrarColoresAPantone1795639273000 {
  async up(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE colorconfigurador
        ADD COLUMN codigoPantone VARCHAR(20) NULL AFTER nombre
    `);

    await queryRunner.query(`
      UPDATE colorconfigurador
      SET activo = 0
      WHERE codigoPantone IS NULL
    `);

    await queryRunner.query(`
      CREATE UNIQUE INDEX UQ_colorconfigurador_codigoPantone
        ON colorconfigurador (codigoPantone)
    `);

    await queryRunner.query(`
      ALTER TABLE colorconfigurador
        DROP COLUMN codigoHex
    `);
  }

  async down(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE colorconfigurador
        ADD COLUMN codigoHex VARCHAR(7) NULL AFTER nombre
    `);

    await queryRunner.query(`
      ALTER TABLE colorconfigurador
        DROP INDEX UQ_colorconfigurador_codigoPantone,
        DROP COLUMN codigoPantone
    `);
  }
};
