// Agrega a pedido la relación con el técnico asignado (usuario con rol TECNICO).
//   - tecnicoId es opcional: los pedidos existentes quedan "sin asignar".
//   - Si se elimina el usuario, el pedido se conserva (ON DELETE SET NULL),
//     igual que la relación pedido -> usuario del cliente.
module.exports = class AgregarTecnicoAPedido1793310000000 {
  async up(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE pedido
        ADD COLUMN tecnicoId VARCHAR(191) DEFAULT NULL AFTER usuarioId,
        ADD KEY IDX_pedido_tecnicoId (tecnicoId),
        ADD CONSTRAINT FK_pedido_tecnico
          FOREIGN KEY (tecnicoId) REFERENCES usuario(id)
          ON DELETE SET NULL
    `);
  }

  async down(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE pedido
        DROP FOREIGN KEY FK_pedido_tecnico,
        DROP KEY IDX_pedido_tecnicoId,
        DROP COLUMN tecnicoId
    `);
  }
};