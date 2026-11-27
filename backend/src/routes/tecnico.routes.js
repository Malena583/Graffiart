const express = require('express');
const router = express.Router();
const {
  listarTecnicos,
  obtenerTecnico,
  crearTecnico,
  editarTecnico,
  cambiarEstadoTecnico,
} = require('../controllers/tecnico.controller');
const {
  verificarToken,
  verificarAdmin,
} = require('../middleware/auth.middleware');

// Gestión de técnicos (solo administradores).
// Se monta en usuario.routes.js bajo /tecnicos, es decir: /api/usuarios/tecnicos
router.get('/', verificarToken, verificarAdmin, listarTecnicos);
router.get('/:id', verificarToken, verificarAdmin, obtenerTecnico);
router.post('/', verificarToken, verificarAdmin, crearTecnico);
router.put('/:id', verificarToken, verificarAdmin, editarTecnico);
router.patch('/:id/estado', verificarToken, verificarAdmin, cambiarEstadoTecnico);

module.exports = router;