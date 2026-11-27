// Prepara la tabla usuario para el módulo de Gestión de Técnicos:
//   1) Agrega el valor TECNICO al enum de roles (no existía).
//   2) Agrega la columna activo para poder activar/desactivar cuentas sin borrarlas.
//
// No modifica filas existentes: todos los usuarios actuales quedan con activo = 1.
module.exports = class AgregarRolTecnicoYActivoUsuario1793300000000 {
  async up(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE usuario
        MODIFY COLUMN rol ENUM('CLIENTE', 'ADMIN', 'TECNICO') NOT NULL DEFAULT 'CLIENTE',
        ADD COLUMN activo TINYINT(1) NOT NULL DEFAULT 1
    `);
  }

  // Para revertir, primero no debe haber usuarios con rol TECNICO
  // (MySQL no permite quitar un valor del enum que todavía se está usando).
  async down(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE usuario
        DROP COLUMN activo,
        MODIFY COLUMN rol ENUM('CLIENTE', 'ADMIN') NOT NULL DEFAULT 'CLIENTE'
    `);
  }
};