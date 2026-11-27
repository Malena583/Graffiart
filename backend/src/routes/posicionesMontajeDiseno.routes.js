const express = require('express');
const router = express.Router();
const {
  listarUbicaciones,
  listarSlotsSvg,
  crearUbicacion,
  editarUbicacion,
  desactivarUbicacion,
} = require('../controllers/posicionesMontajeDiseno.controller');
const {
  verificarToken,
  verificarAdmin,
} = require('../middleware/auth.middleware');

router.use(verificarToken, verificarAdmin);

router.get('/:disenoId/slots', listarSlotsSvg);
router.get('/:disenoId/ubicaciones', listarUbicaciones);
router.post('/:disenoId/ubicaciones', crearUbicacion);
router.put('/:disenoId/ubicaciones/:id', editarUbicacion);
router.delete('/:disenoId/ubicaciones/:id', desactivarUbicacion);

module.exports = router;
