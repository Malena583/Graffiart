const { In } = require('typeorm');
const { AppDataSource } = require('../lib/data-source');
const { esIdValido } = require('../lib/validacionStock');

// Estados que el técnico puede ver. PENDIENTE nunca llega a un técnico.
const ESTADOS_VISIBLES_TECNICO = ['EN_PREPARACION', 'ENVIADO', 'ENTREGADO'];

// Campos de la personalización que se exponen al técnico (lista blanca).
const CAMPOS_CONFIGURACION = [
  'tamano',
  'tamanoNombre',
  'materiales',
  'accesorios',
  'colorNombre',
  'codigoPantone',
  // Se conserva únicamente para consultar snapshots históricos; nunca se usa
  // como referencia de color en configuraciones nuevas.
  'colorHex',
  'resumen',
  'imagen',
];

// Datos mínimos del pedido para listar. Sin precios, hash, usuarioId ni pagos.
const SELECT_LISTADO = {
  id: true,
  codigoPedido: true,
  estado: true,
  clienteNombre: true,
  direccionEnvio: true,
  localidad: true,
  provincia: true,
  createdAt: true,
  updatedAt: true,
  detalles: { id: true, tipo: true, nombreArticulo: true, cantidad: true },
};

// Datos necesarios para preparar y enviar. Sin precios, hash ni usuarioId.
const SELECT_DETALLE = {
  id: true,
  codigoPedido: true,
  estado: true,
  estadoPago: true,
  clienteNombre: true,
  clienteEmail: true,
  clienteTelefono: true,
  direccionEnvio: true,
  localidad: true,
  provincia: true,
  codigoPostal: true,
  createdAt: true,
  updatedAt: true,
  detalles: {
    id: true,
    tipo: true,
    nombreArticulo: true,
    cantidad: true,
    configuracion: true,
    // Sin la imagen binaria del gabinete.
    gabinete: {
      id: true,
      nombre: true,
      marca: true,
      formato: true,
      materialChasis: true,
      panel: true,
      tamano: true,
    },
  },
};

const errorTecnico = (mensaje, status = 400) => {
  const error = new Error(mensaje);
  error.status = status;
  return error;
};

const responderError = (res, error, mensajeGenerico, contexto) => {
  console.error(contexto, error);
  return res.status(error.status || 500).json({
    error: error.status ? error.message : mensajeGenerico,
  });
};

// Misma respuesta para un pedido inexistente y para uno ajeno: el técnico
// no puede descubrir qué pedidos existen.
const pedidoNoEncontrado = () => errorTecnico('No se encontró el pedido.', 404);

// Devuelve solo los campos permitidos de la configuración guardada.
function extraerConfiguracion(texto) {
  if (!texto) return null;

  try {
    const configuracion = JSON.parse(texto);
    if (!configuracion || typeof configuracion !== 'object') return null;

    return Object.fromEntries(
      CAMPOS_CONFIGURACION.filter((campo) => configuracion[campo] !== undefined)
        .map((campo) => [campo, configuracion[campo]]),
    );
  } catch {
    return null;
  }
}

function prepararDetalle(pedido) {
  return {
    ...pedido,
    detalles: (pedido.detalles || []).map((detalle) => ({
      ...detalle,
      configuracion: extraerConfiguracion(detalle.configuracion),
    })),
  };
}

// Busca un pedido por id solo si pertenece al técnico indicado.
async function buscarPedidoDelTecnico(manager, pedidoId, tecnicoId) {
  const pedido = await manager.getRepository('pedido').findOne({
    where: { id: pedidoId, tecnicoId, estado: In(ESTADOS_VISIBLES_TECNICO) },
    relations: { detalles: { gabinete: true } },
    select: SELECT_DETALLE,
    order: { detalles: { id: 'ASC' } },
  });

  if (!pedido) throw pedidoNoEncontrado();
  return prepararDetalle(pedido);
}

async function listarMisPedidosTecnico(req, res) {
  try {
    const { estado } = req.query;

    if (estado !== undefined && !ESTADOS_VISIBLES_TECNICO.includes(estado)) {
      throw errorTecnico(
        `El estado debe ser uno de: ${ESTADOS_VISIBLES_TECNICO.join(', ')}.`,
      );
    }

    const pedidos = await AppDataSource.getRepository('pedido').find({
      where: {
        tecnicoId: req.usuario.id,
        estado: estado ?? In(ESTADOS_VISIBLES_TECNICO),
      },
      relations: { detalles: true },
      select: SELECT_LISTADO,
      order: { createdAt: 'DESC' },
    });

    return res.json(pedidos);
  } catch (error) {
    return responderError(
      res,
      error,
      'No se pudieron obtener los pedidos.',
      'Error al listar pedidos del técnico:',
    );
  }
}

async function obtenerPedidoTecnico(req, res) {
  try {
    if (!esIdValido(req.params.id)) throw pedidoNoEncontrado();

    const pedido = await buscarPedidoDelTecnico(
      AppDataSource.manager,
      req.params.id,
      req.usuario.id,
    );

    return res.json(pedido);
  } catch (error) {
    return responderError(
      res,
      error,
      'No se pudo obtener el pedido.',
      'Error al consultar pedido del técnico:',
    );
  }
}

// Avanza un pedido propio un único paso: `desde` -> `hacia`.
//
// Concurrencia: se bloquea la fila del pedido (pessimistic_write), la misma
// que bloquea el ADMIN al asignar/reasignar/desasignar. Así la propiedad y el
// estado se leen ya serializados y el UPDATE condicional es una segunda
// defensa. Ambos estados origen y destino cuentan como "activos" o liberan al
// técnico (ENTREGADO), por lo que nunca se crea un segundo pedido activo.
// No toca stock ni inventario, ni borra el tecnicoId.
async function avanzarEstadoPedido(req, res, { desde, hacia, mensaje }) {
  try {
    if (!esIdValido(req.params.id)) throw pedidoNoEncontrado();

    const tecnicoId = req.usuario.id;

    const pedido = await AppDataSource.transaction(async (manager) => {
      const pedidoRepo = manager.getRepository('pedido');

      const actual = await pedidoRepo.findOne({
        where: { id: req.params.id },
        select: { id: true, tecnicoId: true, estado: true },
        lock: { mode: 'pessimistic_write' },
      });

      if (!actual || actual.tecnicoId !== tecnicoId) {
        throw pedidoNoEncontrado();
      }

      if (actual.estado !== desde) {
        throw errorTecnico(
          `El pedido está ${actual.estado} y solo puede pasar a ${hacia} desde ${desde}.`,
          409,
        );
      }

      const resultado = await pedidoRepo.update(
        { id: actual.id, tecnicoId, estado: desde },
        { estado: hacia },
      );

      if (resultado.affected !== 1) {
        throw errorTecnico('El pedido cambió de estado. Actualizá e intentá de nuevo.', 409);
      }

      return buscarPedidoDelTecnico(manager, actual.id, tecnicoId);
    });

    return res.json({ mensaje, pedido });
  } catch (error) {
    return responderError(
      res,
      error,
      'No se pudo actualizar el estado del pedido.',
      `Error al pasar pedido a ${hacia}:`,
    );
  }
}

const marcarPedidoEnviado = (req, res) =>
  avanzarEstadoPedido(req, res, {
    desde: 'EN_PREPARACION',
    hacia: 'ENVIADO',
    mensaje: 'Pedido marcado como enviado.',
  });

const marcarPedidoEntregado = (req, res) =>
  avanzarEstadoPedido(req, res, {
    desde: 'ENVIADO',
    hacia: 'ENTREGADO',
    mensaje: 'Pedido marcado como entregado. Ya estás disponible para otro pedido.',
  });

module.exports = {
  listarMisPedidosTecnico,
  obtenerPedidoTecnico,
  marcarPedidoEnviado,
  marcarPedidoEntregado,
};