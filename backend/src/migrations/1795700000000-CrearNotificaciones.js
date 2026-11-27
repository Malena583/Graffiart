module.exports = class CrearNotificaciones1795700000000 {
  async up(queryRunner) {
    await queryRunner.query(`
      CREATE TABLE notificacion (
        id VARCHAR(191) NOT NULL,
        tipoEvento VARCHAR(50) NOT NULL,
        titulo VARCHAR(191) NOT NULL,
        resumen TEXT NOT NULL,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        recursoTipo VARCHAR(50) DEFAULT NULL,
        recursoId VARCHAR(191) DEFAULT NULL,
        claveEvento VARCHAR(191) NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY UQ_notificacion_claveEvento (claveEvento),
        KEY IDX_notificacion_createdAt (createdAt)
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);

    await queryRunner.query(`
      CREATE TABLE notificacionlectura (
        id VARCHAR(191) NOT NULL,
        notificacionId VARCHAR(191) NOT NULL,
        administradorId VARCHAR(191) NOT NULL,
        leidaEn DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        PRIMARY KEY (id),
        UNIQUE KEY UQ_notificacionlectura_notificacion_administrador
          (notificacionId, administradorId),
        KEY IDX_notificacionlectura_administradorId (administradorId),
        CONSTRAINT FK_notificacionlectura_notificacion
          FOREIGN KEY (notificacionId) REFERENCES notificacion(id)
          ON DELETE CASCADE,
        CONSTRAINT FK_notificacionlectura_administrador
          FOREIGN KEY (administradorId) REFERENCES usuario(id)
          ON DELETE CASCADE
      ) ENGINE=InnoDB
        DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci
    `);
  }

  async down(queryRunner) {
    await queryRunner.query('DROP TABLE IF EXISTS notificacionlectura');
    await queryRunner.query('DROP TABLE IF EXISTS notificacion');
  }
};
