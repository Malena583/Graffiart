const express = require('express');
const router = express.Router();
const {
  listarColores,
  listarCatalogoPantone,
  crearColor,
  editarColor,
  cambiarEstadoColor,
} = require('../controllers/Color.controller');
const {
  verificarToken,
  verificarAdmin,
} = require('../middleware/auth.middleware');

router.get('/', verificarToken, verificarAdmin, listarColores);
router.get('/pantone', verificarToken, verificarAdmin, listarCatalogoPantone);
router.post('/', verificarToken, verificarAdmin, crearColor);
router.put('/:id', verificarToken, verificarAdmin, editarColor);
router.patch('/:id/estado', verificarToken, verificarAdmin, cambiarEstadoColor);

module.exports = router;