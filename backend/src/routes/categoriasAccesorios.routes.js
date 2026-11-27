const express = require('express');
const router = express.Router();
const { categoriasAccesorios } = require('../controllers/catalogosInventario.controller');
const { verificarToken, verificarAdmin } = require('../middleware/auth.middleware');

router.use(verificarToken, verificarAdmin);

router.get('/', categoriasAccesorios.listar);
router.get('/:id', categoriasAccesorios.obtener);
router.post('/', categoriasAccesorios.crear);
router.put('/:id', categoriasAccesorios.editar);
router.patch('/:id/estado', categoriasAccesorios.cambiarEstado);

module.exports = router;
