require('dotenv').config();

// Único punto de lectura del secreto JWT. No hay valor de respaldo:
// si JWT_SECRET falta, la aplicación no arranca (este módulo se carga al
// importar las rutas) y por lo tanto nunca se firman ni verifican tokens
// con un secreto inseguro.
const JWT_SECRET = process.env.JWT_SECRET?.trim();
if (!JWT_SECRET) {
  throw new Error('JWT_SECRET must be set to sign and verify tokens.');
}

const JWT_ALGORITHM = 'HS256';

module.exports = { JWT_SECRET, JWT_ALGORITHM };