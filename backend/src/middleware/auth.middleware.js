const jwt = require('jsonwebtoken');
const { repo } = require('../lib/data-source');
const { JWT_SECRET, JWT_ALGORITHM } = require('../lib/jwt');

const ROL_ADMIN = 'ADMIN';
const ROL_TECNICO = 'TECNICO';

// Devuelve el token de un header "Authorization: Bearer <token>" o null si no tiene ese formato.
function extraerToken(authHeader) {
  if (!authHeader?.startsWith('Bearer ')) return null;
  return authHeader.slice('Bearer '.length).trim() || null;
}

// Devuelve el payload si el JWT es válido y no venció; si no, null.
function decodificarToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  } catch {
    return null;
  }
}

// Busca al usuario en la base de datos. Devuelve null si ya no existe o está desactivado.
// El rol sale de la base de datos, no del JWT: un cambio de rol aplica de inmediato.
async function buscarUsuarioActivo(id) {
  const usuario = await repo('usuario').findOne({
    where: { id },
    select: { id: true, email: true, rol: true, activo: true },
  });
  if (!usuario || !usuario.activo) return null;
  return { id: usuario.id, email: usuario.email, rol: usuario.rol };
}

// Valida el token, consulta al usuario y deja en req.usuario datos confiables ({ id, email, rol }).
async function autenticar(req, res, next, token) {
  const payload = decodificarToken(token);
  if (typeof payload?.id !== 'string') {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }

  try {
    const usuario = await buscarUsuarioActivo(payload.id);
    if (!usuario) {
      return res.status(401).json({ error: 'Token inválido o expirado' });
    }
    req.usuario = usuario;
    next();
  } catch {
    res.status(500).json({ error: 'Error interno del servidor' });
  }
}

function verificarToken(req, res, next) {
  const token = extraerToken(req.headers.authorization);
  if (!token) {
    return res.status(401).json({ error: 'Token requerido' });
  }
  return autenticar(req, res, next, token);
}

function verificarTokenOpcional(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    req.usuario = null;
    return next();
  }

  const token = extraerToken(authHeader);
  if (!token) {
    return res.status(401).json({ error: 'Token inválido' });
  }
  return autenticar(req, res, next, token);
}

// Los middlewares de rol deben usarse siempre después de verificarToken,
// que es quien deja en req.usuario el rol actual y vigente.
function verificarAdmin(req, res, next) {
  if (req.usuario?.rol !== ROL_ADMIN) {
    return res.status(403).json({
      error: 'Acceso denegado. Se requieren permisos de administrador.',
    });
  }

  next();
}

function verificarTecnico(req, res, next) {
  if (req.usuario?.rol !== ROL_TECNICO) {
    return res.status(403).json({
      error: 'Acceso denegado. Se requieren permisos de técnico.',
    });
  }

  next();
}

module.exports = {
  verificarToken,
  verificarTokenOpcional,
  verificarAdmin,
  verificarTecnico,
};