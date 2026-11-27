const express = require('express');
const router = express.Router();
const { categoriasComponentes } = require('../controllers/catalogosInventario.controller');
const { verificarToken, verificarAdmin } = require('../middleware/auth.middleware');

router.use(verificarToken, verificarAdmin);

router.get('/', categoriasComponentes.listar);
router.get('/:id', categoriasComponentes.obtener);
router.post('/', categoriasComponentes.crear);
router.put('/:id', categoriasComponentes.editar);
router.patch('/:id/estado', categoriasComponentes.cambiarEstado);

module.exports = router;
