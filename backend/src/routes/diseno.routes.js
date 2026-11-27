const express = require('express');
const router = express.Router();
const { listarDisenos, crearDiseno, actualizarDiseno, eliminarDiseno } = require('../controllers/diseno.controller');
const disenoGabineteRoutes = require('./disenoGabinete.routes');
const { verificarToken } = require('../middleware/auth.middleware');

router.use(verificarToken);

// Catálogo de diseños de gabinete que administra el ADMIN (/api/disenos/catalogo).
// Va antes de las rutas con :id para que "catalogo" no se confunda con un id.
router.use('/catalogo', disenoGabineteRoutes);

// Diseños personales guardados por cada cliente.
router.get('/', listarDisenos);
router.post('/', crearDiseno);
router.put('/:id', actualizarDiseno);
router.delete('/:id', eliminarDiseno);

module.exports = router;
