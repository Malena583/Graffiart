// Retira CONFIRMADO y CANCELADO del enum pedido.estado.
//   Antes:   PENDIENTE, CONFIRMADO, EN_PREPARACION, ENVIADO, ENTREGADO, CANCELADO
//   Después: PENDIENTE, EN_PREPARACION, ENVIADO, ENTREGADO
//
// SEGURIDAD: esta migración NO modifica ningún pedido. Si existe algún pedido
// con CONFIRMADO o CANCELADO, se detiene sin cambiar nada y muestra cuántos
// hay: esos registros hay que revisarlos a mano antes de reintentar. (MySQL en
// modo estricto también rechazaría el ALTER, pero así el mensaje es claro.)
//
// Tampoco toca inventario ni estadoPago.
module.exports = class RetirarEstadosCanceladoYConfirmado1793320000000 {
  async up(queryRunner) {
    const filas = await queryRunner.query(
      `SELECT estado, COUNT(*) AS total
         FROM pedido
        WHERE estado IN ('CONFIRMADO', 'CANCELADO')
        GROUP BY estado`,
    );

    if (filas.length > 0) {
      const detalle = filas
        .map((fila) => `${fila.estado}: ${Number(fila.total)}`)
        .join(', ');
      throw new Error(
        `No se puede retirar el estado: hay pedidos con estados que se quitarán (${detalle}). ` +
          'Revisalos manualmente antes de volver a ejecutar esta migración. No se modificó ningún dato.',
      );
    }

    await queryRunner.query(`
      ALTER TABLE pedido
        MODIFY COLUMN estado
          ENUM('PENDIENTE', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO')
          NOT NULL DEFAULT 'PENDIENTE'
    `);
  }

  // Solo vuelve a agregar los valores al enum; no restaura datos.
  async down(queryRunner) {
    await queryRunner.query(`
      ALTER TABLE pedido
        MODIFY COLUMN estado
          ENUM('PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO')
          NOT NULL DEFAULT 'PENDIENTE'
    `);
  }
};