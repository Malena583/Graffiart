const express = require('express');
const router = express.Router();
const { componentesPC } = require('../controllers/catalogosInventario.controller');
const { verificarToken, verificarAdmin } = require('../middleware/auth.middleware');

router.use(verificarToken, verificarAdmin);

router.get('/', componentesPC.listar);
router.get('/:id', componentesPC.obtener);
router.post('/', componentesPC.crear);
router.put('/:id', componentesPC.editar);
router.patch('/:id/estado', componentesPC.cambiarEstado);

module.exports = router;
