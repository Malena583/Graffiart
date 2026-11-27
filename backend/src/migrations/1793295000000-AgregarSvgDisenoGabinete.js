// Agrega a disenogabinete las columnas para guardar la plantilla SVG.
// No elimina nada: las columnas de imagen anteriores (imagenFrontal e
// imagenIzquierda) quedan en la tabla sin uso, para no perder datos.
module.exports = class AgregarSvgDisenoGabinete1793295000000 {
  async up(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE disenogabinete
        ADD COLUMN svg LONGTEXT DEFAULT NULL AFTER descripcion,
        ADD COLUMN svgNombreArchivo VARCHAR(255) DEFAULT NULL AFTER svg
    `);
  }

  async down(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE disenogabinete
        DROP COLUMN svgNombreArchivo,
        DROP COLUMN svg
    `);
  }
};