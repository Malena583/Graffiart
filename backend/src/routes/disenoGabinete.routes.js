const express = require('express');
const router = express.Router();
const {
  listarDisenosGabinete,
  obtenerDisenoGabinete,
  crearDisenoGabinete,
  editarDisenoGabinete,
  cambiarEstadoDisenoGabinete,
} = require('../controllers/disenoGabinete.controller');
const {
  verificarToken,
  verificarAdmin,
} = require('../middleware/auth.middleware');

// Catálogo de diseños de gabinete (solo administradores).
// Se monta en diseno.routes.js bajo /catalogo, es decir: /api/disenos/catalogo
router.get('/', verificarToken, verificarAdmin, listarDisenosGabinete);
router.get('/:id', verificarToken, verificarAdmin, obtenerDisenoGabinete);
router.post('/', verificarToken, verificarAdmin, crearDisenoGabinete);
router.put('/:id', verificarToken, verificarAdmin, editarDisenoGabinete);
router.patch('/:id/estado', verificarToken, verificarAdmin, cambiarEstadoDisenoGabinete);

module.exports = router;