// Estados y reglas compartidas de los pedidos.
// Lo usan pedido.controller (asignación) y tecnico.controller (desactivación)
// para que ambos apliquen exactamente el mismo criterio de "pedido activo".

// Estados del pedido (columna `estado`). No confundir con `estadoPago`.
const ESTADOS_PEDIDO = ['PENDIENTE', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO'];

// Todo pedido nuevo nace PENDIENTE: todavía no tiene técnico asignado.
const ESTADO_INICIAL_PEDIDO = 'PENDIENTE';

// Pedido "activo" = ocupa a su técnico. Al llegar a ENTREGADO el técnico
// queda libre (el pedido conserva su tecnicoId como historial).
const ESTADOS_PEDIDO_ACTIVOS = ['EN_PREPARACION', 'ENVIADO'];

const ROL_TECNICO = 'TECNICO';

// Cuenta los pedidos activos de un técnico.
//   manager: EntityManager de la transacción en curso.
//   excluirPedidoId: pedido que se ignora en la cuenta (opcional).
// Para que el resultado sea fiable ante operaciones simultáneas, quien la
// llame debe haber bloqueado antes la fila del técnico (pessimistic_write).
async function contarPedidosActivosDeTecnico(
  manager,
  tecnicoId,
  excluirPedidoId = null,
) {
  const consulta = manager
    .getRepository('pedido')
    .createQueryBuilder('p')
    .where('p.tecnicoId = :tecnicoId', { tecnicoId })
    .andWhere('p.estado IN (:...estados)', { estados: ESTADOS_PEDIDO_ACTIVOS });

  if (excluirPedidoId) {
    consulta.andWhere('p.id <> :excluirPedidoId', { excluirPedidoId });
  }

  return consulta.getCount();
}

module.exports = {
  ESTADOS_PEDIDO,
  ESTADO_INICIAL_PEDIDO,
  ESTADOS_PEDIDO_ACTIVOS,
  ROL_TECNICO,
  contarPedidosActivosDeTecnico,
};