const bcrypt = require('bcrypt');
const { AppDataSource, repo } = require('../lib/data-source');
const {
  ROL_TECNICO,
  contarPedidosActivosDeTecnico,
} = require('../lib/pedidoEstados');

// Gestión de cuentas con rol TECNICO desde el panel de administración.
// Trabaja sobre la misma tabla/entidad "usuario" que usan el login y el registro
// de clientes. Nunca toca cuentas de otros roles ni devuelve contraseñas/hashes.

const SALT_ROUNDS = 10; // mismo costo de bcrypt que auth.controller.js
const MIN_PASSWORD = 8; // mismo mínimo que el registro de clientes
const MAX_PASSWORD_BYTES = 72; // bcrypt ignora lo que supere 72 bytes
const MAX_TEXTO = 191; // largo de las columnas de la entidad usuario

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const codigoDeError = (error) => error.code || error.driverError?.code;
const esDuplicado = (error) => codigoDeError(error) === 'ER_DUP_ENTRY';

const MENSAJE_EMAIL_DUPLICADO = 'Ya existe una cuenta con ese email';

// Campos que se pueden devolver. passwordHash NUNCA está en esta lista.
const CAMPOS_PUBLICOS = {
  id: true,
  nombre: true,
  apellido: true,
  email: true,
  telefono: true,
  rol: true,
  activo: true,
  fechaRegistro: true,
};

const formatear = (usuario) => ({
  id: usuario.id,
  nombre: usuario.nombre,
  apellido: usuario.apellido,
  email: usuario.email,
  telefono: usuario.telefono ?? null,
  rol: usuario.rol,
  activo: usuario.activo,
  fechaRegistro: usuario.fechaRegistro,
});

const texto = (valor) => (typeof valor === 'string' ? valor.trim() : '');

// Valida y normaliza los datos recibidos.
// - El rol NUNCA se toma del body: toda cuenta de este módulo es TECNICO.
// - La contraseña es obligatoria al crear y opcional al editar (vacía = se conserva).
function validarCampos(body, esCreacion) {
  const nombre = texto(body.nombre);
  if (!nombre) return { error: 'El nombre es obligatorio' };
  if (nombre.length > MAX_TEXTO) {
    return { error: `El nombre no puede superar los ${MAX_TEXTO} caracteres` };
  }

  const apellido = texto(body.apellido);
  if (!apellido) return { error: 'El apellido es obligatorio' };
  if (apellido.length > MAX_TEXTO) {
    return { error: `El apellido no puede superar los ${MAX_TEXTO} caracteres` };
  }

  const email = texto(body.email).toLowerCase();
  if (!email) return { error: 'El email es obligatorio' };
  if (email.length > MAX_TEXTO || !EMAIL_VALIDO.test(email)) {
    return { error: 'Ingresá un email válido' };
  }

  const telefono = texto(body.telefono);
  if (telefono.length > MAX_TEXTO) {
    return { error: `El teléfono no puede superar los ${MAX_TEXTO} caracteres` };
  }

  const data = { nombre, apellido, email, telefono: telefono || null };

  const password = typeof body.password === 'string' ? body.password : '';
  if (esCreacion && !password) {
    return { error: 'La contraseña es obligatoria' };
  }
  if (password) {
    if (password.length < MIN_PASSWORD) {
      return { error: `La contraseña debe tener al menos ${MIN_PASSWORD} caracteres` };
    }
    if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
      return { error: `La contraseña no puede superar los ${MAX_PASSWORD_BYTES} bytes` };
    }
    data.password = password;
  }

  return { data };
}

// Busca un técnico (solo rol TECNICO) por id.
const buscarTecnico = (id) => repo('usuario').findOneBy({ id, rol: ROL_TECNICO });

// Otro usuario (de cualquier rol) con el mismo email.
async function emailEnUso(email, idActual = null) {
  const otro = await repo('usuario').findOne({
    where: { email },
    select: { id: true },
  });
  return Boolean(otro) && otro.id !== idActual;
}

async function listarTecnicos(req, res) {
  try {
    const tecnicos = await repo('usuario').find({
      where: { rol: ROL_TECNICO },
      select: CAMPOS_PUBLICOS,
      order: { apellido: 'ASC', nombre: 'ASC' },
    });
    return res.json(tecnicos);
  } catch (error) {
    console.error('Error al listar técnicos:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los técnicos' });
  }
}

async function obtenerTecnico(req, res) {
  try {
    const tecnico = await repo('usuario').findOne({
      where: { id: req.params.id, rol: ROL_TECNICO },
      select: CAMPOS_PUBLICOS,
    });
    if (!tecnico) return res.status(404).json({ error: 'Técnico no encontrado' });
    return res.json(tecnico);
  } catch (error) {
    console.error('Error al obtener técnico:', error);
    return res.status(500).json({ error: 'No se pudo obtener el técnico' });
  }
}

async function crearTecnico(req, res) {
  const { data, error } = validarCampos(req.body || {}, true);
  if (error) return res.status(400).json({ error });

  try {
    if (await emailEnUso(data.email)) {
      return res.status(409).json({ error: MENSAJE_EMAIL_DUPLICADO });
    }

    const creado = await repo('usuario').save(
      repo('usuario').create({
        nombre: data.nombre,
        apellido: data.apellido,
        email: data.email,
        telefono: data.telefono,
        passwordHash: await bcrypt.hash(data.password, SALT_ROUNDS),
        rol: ROL_TECNICO,
        activo: true,
        emailVerificado: true, // igual que el registro actual: no hay verificación de email
      }),
    );

    return res.status(201).json(formatear(creado));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({ error: MENSAJE_EMAIL_DUPLICADO });
    }
    console.error('Error al crear técnico:', err);
    return res.status(500).json({ error: 'No se pudo crear el técnico' });
  }
}

async function editarTecnico(req, res) {
  const { id } = req.params;
  const { data, error } = validarCampos(req.body || {}, false);
  if (error) return res.status(400).json({ error });

  try {
    const existente = await buscarTecnico(id);
    if (!existente) return res.status(404).json({ error: 'Técnico no encontrado' });

    if (await emailEnUso(data.email, id)) {
      return res.status(409).json({ error: MENSAJE_EMAIL_DUPLICADO });
    }

    existente.nombre = data.nombre;
    existente.apellido = data.apellido;
    existente.email = data.email;
    existente.telefono = data.telefono;
    if (data.password) {
      existente.passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
    }

    const actualizado = await repo('usuario').save(existente);
    return res.json(formatear(actualizado));
  } catch (err) {
    if (esDuplicado(err)) {
      return res.status(409).json({ error: MENSAJE_EMAIL_DUPLICADO });
    }
    console.error('Error al editar técnico:', err);
    return res.status(500).json({ error: 'No se pudo actualizar el técnico' });
  }
}

// Activa o desactiva la cuenta. Las cuentas de técnicos nunca se eliminan.
// Para desactivar, el técnico no puede tener pedidos activos (EN_PREPARACION o
// ENVIADO): primero se reasignan o se entregan. La fila del técnico se bloquea
// igual que al asignar un pedido, así una desactivación y una asignación
// simultáneas no pueden cruzarse.
async function cambiarEstadoTecnico(req, res) {
  const { id } = req.params;
  const { activo } = req.body || {};

  if (typeof activo !== 'boolean') {
    return res.status(400).json({ error: 'El estado no es válido' });
  }

  try {
    const actualizado = await AppDataSource.transaction(async (manager) => {
      const usuarioRepo = manager.getRepository('usuario');

      const existente = await usuarioRepo.findOne({
        where: { id, rol: ROL_TECNICO },
        lock: { mode: 'pessimistic_write' },
      });
      if (!existente) {
        const error = new Error('Técnico no encontrado');
        error.status = 404;
        throw error;
      }

      if (!activo) {
        const pedidosActivos = await contarPedidosActivosDeTecnico(manager, id);
        if (pedidosActivos > 0) {
          const error = new Error(
            `No se puede desactivar: el técnico tiene ${pedidosActivos} pedido${
              pedidosActivos === 1 ? '' : 's'
            } activo${
              pedidosActivos === 1 ? '' : 's'
            }. Reasignalo${
              pedidosActivos === 1 ? '' : 's'
            } a otro técnico o esperá a que se entregue${
              pedidosActivos === 1 ? '' : 'n'
            }.`,
          );
          error.status = 409;
          throw error;
        }
      }

      await usuarioRepo.update({ id, rol: ROL_TECNICO }, { activo });
      return { ...existente, activo };
    });

    return res.json(formatear(actualizado));
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ error: err.message });
    }
    console.error('Error al cambiar el estado del técnico:', err);
    return res.status(500).json({ error: 'No se pudo cambiar el estado del técnico' });
  }
}

module.exports = {
  listarTecnicos,
  obtenerTecnico,
  crearTecnico,
  editarTecnico,
  cambiarEstadoTecnico,
};