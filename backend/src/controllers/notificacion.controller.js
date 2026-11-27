const {
  listarNotificaciones: listarNotificacionesService,
  contarNoLeidas,
  marcarNotificacionLeida: marcarNotificacionLeidaService,
  marcarTodasLeidas,
} = require('../lib/notificacion.service');

const MAX_LIMITE = 100;

function enteroPositivoSeguro(valor, predeterminado) {
  if (valor === undefined) return predeterminado;
  if (typeof valor !== 'string' || !/^[0-9]+$/.test(valor)) return null;

  const numero = Number(valor);
  return Number.isSafeInteger(numero) && numero > 0 ? numero : null;
}

function obtenerPaginacion(query) {
  const pagina = enteroPositivoSeguro(query.pagina, 1);
  const limite = enteroPositivoSeguro(query.limite, 20);

  if (pagina === null) {
    return { error: 'La página debe ser un entero positivo.' };
  }
  if (limite === null || limite > MAX_LIMITE) {
    return { error: `El límite debe ser un entero entre 1 y ${MAX_LIMITE}.` };
  }

  if (!Number.isSafeInteger((pagina - 1) * limite)) {
    return { error: 'La página solicitada está fuera de rango.' };
  }

  return { pagina, limite };
}

async function listar(req, res) {
  const paginacion = obtenerPaginacion(req.query);
  if (paginacion.error) return res.status(400).json({ error: paginacion.error });

  try {
    const resultado = await listarNotificacionesService(
      req.usuario.id,
      paginacion,
    );
    return res.json(resultado);
  } catch (error) {
    console.error('Error al listar notificaciones:', error);
    return res.status(500).json({ error: 'No se pudieron obtener las notificaciones.' });
  }
}

async function obtenerContador(req, res) {
  try {
    const noLeidas = await contarNoLeidas(req.usuario.id);
    return res.json({ noLeidas });
  } catch (error) {
    console.error('Error al contar notificaciones no leídas:', error);
    return res.status(500).json({ error: 'No se pudo obtener el contador.' });
  }
}

async function marcarLeida(req, res) {
  try {
    const lectura = await marcarNotificacionLeidaService(
      req.params.id,
      req.usuario.id,
    );
    if (!lectura) {
      return res.status(404).json({ error: 'Notificación no encontrada.' });
    }
    return res.json({ lectura });
  } catch (error) {
    console.error('Error al marcar notificación como leída:', error);
    return res.status(500).json({ error: 'No se pudo marcar la notificación.' });
  }
}

async function marcarTodas(req, res) {
  try {
    const marcadas = await marcarTodasLeidas(req.usuario.id);
    return res.json({ marcadas });
  } catch (error) {
    console.error('Error al marcar todas las notificaciones:', error);
    return res.status(500).json({ error: 'No se pudieron marcar las notificaciones.' });
  }
}

module.exports = { listar, obtenerContador, marcarLeida, marcarTodas };
