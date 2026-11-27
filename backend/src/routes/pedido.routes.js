const express = require('express');
const router = express.Router();

const {
  crearPedido,
  listarPedidos,
  obtenerMisPedidos,
  obtenerPedidoPorSeguimiento,
  listarTecnicosDisponibles,
  asignarTecnicoPedido,
  desasignarTecnicoPedido,
} = require('../controllers/pedido.controller');

const {
  listarMisPedidosTecnico,
  obtenerPedidoTecnico,
  marcarPedidoEnviado,
  marcarPedidoEntregado,
} = require('../controllers/pedidoTecnico.controller');

const {
  verificarToken,
  verificarTokenOpcional,
  verificarAdmin,
  verificarTecnico,
} = require('../middleware/auth.middleware');

// Crear pedido: permite clientes registrados e invitados
router.post('/', verificarTokenOpcional, crearPedido);

// Seguimiento de pedidos para invitados
router.get('/seguimiento', obtenerPedidoPorSeguimiento);

// Pedidos del cliente que inició sesión
router.get('/mis-pedidos', verificarToken, obtenerMisPedidos);

// Administración de pedidos (solo ADMIN: consulta, asignación, reasignación y
// desasignación de técnicos). El ADMIN no cambia estados a mano: el estado
// cambia al asignar/desasignar, y el avance posterior corresponde al técnico.
router.get('/', verificarToken, verificarAdmin, listarPedidos);
router.get(
  '/tecnicos-disponibles',
  verificarToken,
  verificarAdmin,
  listarTecnicosDisponibles
);
// Asigna o reasigna el técnico del pedido.
router.patch(
  '/:id/tecnico',
  verificarToken,
  verificarAdmin,
  asignarTecnicoPedido
);
// Quita el técnico del pedido (solo si está EN_PREPARACION).
router.delete(
  '/:id/tecnico',
  verificarToken,
  verificarAdmin,
  desasignarTecnicoPedido
);

// Pedidos del técnico (solo TECNICO, y solo sus propios pedidos). El técnico
// avanza el estado un paso a la vez; el ADMIN no usa estas rutas.
// '/tecnico/mis-pedidos' va antes de '/tecnico/:id' para no ser capturada por él.
router.get('/tecnico/mis-pedidos', verificarToken, verificarTecnico, listarMisPedidosTecnico);
router.get('/tecnico/:id', verificarToken, verificarTecnico, obtenerPedidoTecnico);
router.patch('/tecnico/:id/enviado', verificarToken, verificarTecnico, marcarPedidoEnviado);
router.patch('/tecnico/:id/entregado', verificarToken, verificarTecnico, marcarPedidoEntregado);

module.exports = router;