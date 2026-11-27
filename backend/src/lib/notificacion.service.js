const DUPLICATE_ENTRY_CODES = new Set(['ER_DUP_ENTRY', 1062]);

function obtenerManagerPredeterminado() {
  return require('./data-source').AppDataSource.manager;
}

const isDuplicateEntry = (error) =>
  DUPLICATE_ENTRY_CODES.has(error?.code) ||
  DUPLICATE_ENTRY_CODES.has(error?.errno) ||
  DUPLICATE_ENTRY_CODES.has(error?.driverError?.code) ||
  DUPLICATE_ENTRY_CODES.has(error?.driverError?.errno);

function validarNotificacion(datos) {
  if (!datos || typeof datos !== 'object') {
    throw new TypeError('Los datos de la notificación son obligatorios.');
  }

  const campos = ['tipoEvento', 'titulo', 'resumen', 'claveEvento'];
  for (const campo of campos) {
    if (typeof datos[campo] !== 'string' || !datos[campo].trim()) {
      throw new TypeError(`El campo ${campo} es obligatorio.`);
    }
  }

  if (datos.tipoEvento.trim().length > 50 || datos.titulo.trim().length > 191) {
    throw new TypeError('El tipo o título de la notificación es demasiado largo.');
  }

  if (datos.claveEvento.trim().length > 191) {
    throw new TypeError('La clave del evento es demasiado larga.');
  }

  for (const campo of ['recursoTipo', 'recursoId']) {
    const maxLength = campo === 'recursoTipo' ? 50 : 191;
    if (
      datos[campo] != null &&
      (typeof datos[campo] !== 'string' || datos[campo].length > maxLength)
    ) {
      throw new TypeError(`El campo ${campo} no es válido.`);
    }
  }
}

function validarAdministradorId(administradorId) {
  if (typeof administradorId !== 'string' || !administradorId.trim()) {
    throw new TypeError('El administrador es obligatorio.');
  }
}

async function buscarNotificacionActual(manager, claveEvento) {
  const [notificacion] = await manager.query(
    `SELECT
       id,
       tipoEvento,
       titulo,
       resumen,
       createdAt,
       recursoTipo,
       recursoId,
       claveEvento
     FROM notificacion
     WHERE claveEvento = ?
     FOR SHARE`,
    [claveEvento],
  );
  return notificacion || null;
}

async function registrarNotificacion(datos, manager = obtenerManagerPredeterminado()) {
  validarNotificacion(datos);
  const notificacionRepo = manager.getRepository('notificacion');
  const claveEvento = datos.claveEvento.trim();

  const existente = await notificacionRepo.findOneBy({ claveEvento });
  if (existente) return existente;

  const notificacion = notificacionRepo.create({
    tipoEvento: datos.tipoEvento.trim(),
    titulo: datos.titulo.trim(),
    resumen: datos.resumen.trim(),
    recursoTipo: datos.recursoTipo?.trim() || null,
    recursoId: datos.recursoId?.trim() || null,
    claveEvento,
  });

  try {
    return await notificacionRepo.save(notificacion);
  } catch (error) {
    if (!isDuplicateEntry(error)) throw error;

    const creadaPorOtraSolicitud = await buscarNotificacionActual(
      manager,
      claveEvento,
    );
    if (creadaPorOtraSolicitud) return creadaPorOtraSolicitud;
    throw error;
  }
}

async function listarNotificaciones(
  administradorId,
  { pagina = 1, limite = 20 } = {},
  manager = obtenerManagerPredeterminado(),
) {
  validarAdministradorId(administradorId);
  if (!Number.isSafeInteger(pagina) || pagina < 1) {
    throw new TypeError('La página debe ser un entero positivo.');
  }
  if (!Number.isSafeInteger(limite) || limite < 1 || limite > 100) {
    throw new TypeError('El límite debe ser un entero entre 1 y 100.');
  }

  const offset = (pagina - 1) * limite;
  if (!Number.isSafeInteger(offset)) {
    throw new TypeError('La página solicitada está fuera de rango.');
  }
  const notificaciones = await manager.query(
    `SELECT
       n.id,
       n.tipoEvento,
       n.titulo,
       n.resumen,
       n.createdAt,
       n.recursoTipo,
       n.recursoId,
       n.claveEvento,
       CASE WHEN l.id IS NULL THEN 0 ELSE 1 END AS leida,
       l.leidaEn
     FROM notificacion n
     LEFT JOIN notificacionlectura l
       ON l.notificacionId = n.id
       AND l.administradorId = ?
     ORDER BY n.createdAt DESC, n.id DESC
     LIMIT ? OFFSET ?`,
    [administradorId, limite, offset],
  );
  const [conteo] = await manager.query(
    'SELECT COUNT(*) AS total FROM notificacion',
  );
  const total = Number(conteo?.total || 0);

  return {
    notificaciones: notificaciones.map((notificacion) => ({
      ...notificacion,
      leida: Number(notificacion.leida) === 1,
    })),
    paginacion: {
      pagina,
      limite,
      total,
      paginas: Math.ceil(total / limite),
    },
  };
}

async function contarNoLeidas(
  administradorId,
  manager = obtenerManagerPredeterminado(),
) {
  validarAdministradorId(administradorId);
  const [resultado] = await manager.query(
    `SELECT COUNT(*) AS total
     FROM notificacion n
     LEFT JOIN notificacionlectura l
       ON l.notificacionId = n.id
       AND l.administradorId = ?
     WHERE l.id IS NULL`,
    [administradorId],
  );

  return Number(resultado?.total || 0);
}

async function marcarNotificacionLeida(
  notificacionId,
  administradorId,
  manager = obtenerManagerPredeterminado(),
) {
  validarAdministradorId(administradorId);
  if (typeof notificacionId !== 'string' || !notificacionId.trim()) {
    throw new TypeError('El identificador de notificación es obligatorio.');
  }

  const [notificacion] = await manager.query(
    'SELECT id FROM notificacion WHERE id = ? LIMIT 1',
    [notificacionId],
  );
  if (!notificacion) return null;

  try {
    await manager.query(
      `INSERT INTO notificacionlectura
         (id, notificacionId, administradorId, leidaEn)
       VALUES (UUID(), ?, ?, CURRENT_TIMESTAMP(3))`,
      [notificacionId, administradorId],
    );
  } catch (error) {
    if (!isDuplicateEntry(error)) throw error;
  }

  const [lectura] = await manager.query(
    `SELECT id, notificacionId, administradorId, leidaEn
     FROM notificacionlectura
     WHERE notificacionId = ? AND administradorId = ?
     LIMIT 1`,
    [notificacionId, administradorId],
  );

  return lectura;
}

async function marcarTodasLeidas(
  administradorId,
  manager = obtenerManagerPredeterminado(),
) {
  validarAdministradorId(administradorId);
  const resultado = await manager.query(
    `INSERT INTO notificacionlectura
       (id, notificacionId, administradorId, leidaEn)
     SELECT UUID(), n.id, ?, CURRENT_TIMESTAMP(3)
     FROM notificacion n
     LEFT JOIN notificacionlectura l
       ON l.notificacionId = n.id
       AND l.administradorId = ?
     WHERE l.id IS NULL
     ON DUPLICATE KEY UPDATE id = notificacionlectura.id`,
    [administradorId, administradorId],
  );

  return Number(resultado?.affectedRows || 0);
}

module.exports = {
  registrarNotificacion,
  listarNotificaciones,
  contarNoLeidas,
  marcarNotificacionLeida,
  marcarTodasLeidas,
};
