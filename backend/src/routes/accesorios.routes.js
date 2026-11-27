const express = require('express');
const router = express.Router();
const { accesorios } = require('../controllers/catalogosInventario.controller');
const { verificarToken, verificarAdmin } = require('../middleware/auth.middleware');

router.use(verificarToken, verificarAdmin);

router.get('/', accesorios.listar);
router.get('/:id', accesorios.obtener);
router.post('/', accesorios.crear);
router.put('/:id', accesorios.editar);
router.patch('/:id/estado', accesorios.cambiarEstado);

module.exports = router;
