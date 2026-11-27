const express = require('express');
const router = express.Router();

const {
  listar,
  obtenerContador,
  marcarLeida,
  marcarTodas,
} = require('../controllers/notificacion.controller');
const {
  verificarToken,
  verificarAdmin,
} = require('../middleware/auth.middleware');

router.use(verificarToken, verificarAdmin);

router.get('/no-leidas/contador', obtenerContador);
router.get('/', listar);
router.patch('/leidas', marcarTodas);
router.patch('/:id/leida', marcarLeida);

module.exports = router;
