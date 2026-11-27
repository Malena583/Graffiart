const express = require('express');
const router = express.Router();
const { getPerfil, updatePerfil } = require('../controllers/usuario.controller');
const tecnicoRoutes = require('./tecnico.routes');
const { verificarToken } = require('../middleware/auth.middleware');

router.get('/perfil', verificarToken, getPerfil);
router.put('/perfil', verificarToken, updatePerfil);

// Gestión de técnicos para el ADMIN (/api/usuarios/tecnicos).
router.use('/tecnicos', tecnicoRoutes);

module.exports = router;