const express = require('express');
const {
  obtenerOpcionesConfigurador,
} = require('../controllers/configuradorOpciones.controller');

const router = express.Router();

router.get('/opciones', obtenerOpcionesConfigurador);

module.exports = router;
