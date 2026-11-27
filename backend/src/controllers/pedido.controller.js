const crypto = require('crypto');
const { In } = require('typeorm');
const { AppDataSource } = require('../lib/data-source');
const {
  normalizarCodigoPantone,
  esCodigoPantoneSolidCoated,
} = require('../lib/pantone');
const {
  MENSAJES_STOCK,
  normalizarCantidad,
  esIdValido,
  sonIdsValidos,
} = require('../lib/validacionStock');
const {
  ESTADO_INICIAL_PEDIDO,
  ESTADOS_PEDIDO_ACTIVOS,
  ROL_TECNICO,
  contarPedidosActivosDeTecnico,
} = require('../lib/pedidoEstados');
const { registrarNotificacion } = require('../lib/notificacion.service');
const { registrarEventosInventario } = require('../lib/notificacionInventario');

// Estados en los que ADMIN puede asignar o reasignar un técnico.
const ESTADOS_ASIGNABLES = ['PENDIENTE', 'EN_PREPARACION', 'ENVIADO'];

// Campos del técnico que se devuelven al ADMIN (nunca passwordHash).
const CAMPOS_TECNICO = {
  id: true,
  nombre: true,
  apellido: true,
  email: true,
  activo: true,
};

// Campos de un pedido para el panel ADMIN. Lo comparten el listado y la
// respuesta de la asignación. No incluye codigoSeguimientoHash.
const SELECT_PEDIDO_ADMIN = {
  id: true,
  codigoPedido: true,
  usuarioId: true,
  tecnicoId: true,
  clienteNombre: true,
  clienteEmail: true,
  clienteTelefono: true,
  direccionEnvio: true,
  localidad: true,
  provincia: true,
  codigoPostal: true,
  subtotal: true,
  costoEnvio: true,
  total: true,
  estado: true,
  estadoPago: true,
  metodoPago: true,
  createdAt: true,
  updatedAt: true,
  detalles: true,
  usuario: { id: true, nombre: true, apellido: true, email: true },
  tecnico: CAMPOS_TECNICO,
};

const RELACIONES_PEDIDO_ADMIN = { detalles: true, usuario: true, tecnico: true };

const errorPedido = (mensaje, status = 400) => {
  const error = new Error(mensaje);
  error.status = status;
  return error;
};

const hashSeguimiento = (codigo) =>
  crypto.createHash('sha256').update(codigo).digest('hex');

const generarCodigoPedido = () =>
  `GA-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;

const numero = (valor) => Number(Number(valor).toFixed(2));

// Criterio único de orden para bloquear filas de inventario al crear el pedido,
// para que dos compras simultáneas bloqueen siempre en el mismo orden.
const compararParaBloqueo = (a, b) =>
  `${a.entidad}:${a.articuloId}`.localeCompare(`${b.entidad}:${b.articuloId}`);

function obtenerUsuarioId(req) {
  return req.usuario?.id ?? req.usuario?.usuarioId ?? null;
}

function validarCliente(cliente) {
  const campos = [
    'nombre',
    'email',
    'direccionEnvio',
    'localidad',
    'provincia',
  ];

  for (const campo of campos) {
    if (
      typeof cliente?.[campo] !== 'string' ||
      !cliente[campo].trim()
    ) {
      throw errorPedido(`El campo ${campo} es obligatorio.`);
    }
  }

  if (
    cliente.nombre.length > 191 ||
    cliente.email.length > 191 ||
    cliente.direccionEnvio.length > 191 ||
    cliente.localidad.length > 100 ||
    cliente.provincia.length > 100 ||
    (cliente.telefono && cliente.telefono.length > 50) ||
    (cliente.codigoPostal && cliente.codigoPostal.length > 20)
  ) {
    throw errorPedido('Uno o más datos del cliente son demasiado largos.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cliente.email.trim())) {
    throw errorPedido('El correo electrónico no es válido.');
  }
}

function validarItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw errorPedido('El carrito está vacío.');
  }

  if (items.length > 50) {
    throw errorPedido('El pedido contiene demasiados artículos.');
  }

  for (const item of items) {
    if (!item || typeof item !== 'object') {
      throw errorPedido(MENSAJES_STOCK.cantidadInvalida);
    }

    if (normalizarCantidad(item.cantidad) === null) {
      throw errorPedido(MENSAJES_STOCK.cantidadInvalida);
    }

    if (!['GABINETE', 'PERSONALIZADO'].includes(item.tipo)) {
      throw errorPedido('Hay un tipo de artículo no válido.');
    }

    if (item.tipo === 'GABINETE' && !esIdValido(item.gabineteId)) {
      throw errorPedido(MENSAJES_STOCK.gabineteIdInvalido);
    }

    if (item.tipo === 'PERSONALIZADO') {
      if (
        !item.configuracion ||
        typeof item.configuracion !== 'object' ||
        Array.isArray(item.configuracion)
      ) {
        throw errorPedido('La configuración de un gabinete no es válida.');
      }

      const { tamanoId, tamano, materialIds, accesorioIds } =
        item.configuracion;
      const { colorId, codigoPantone } = item.configuracion;

      if (!esIdValido(tamanoId ?? tamano)) {
        throw errorPedido(MENSAJES_STOCK.tamanoInvalido);
      }

      // Evita consultar con valores nulos u objetos en lugar de IDs.
      if (!sonIdsValidos(materialIds) || !sonIdsValidos(accesorioIds)) {
        throw errorPedido(MENSAJES_STOCK.idsInvalidos);
      }

      // Solo las configuraciones personalizadas (tipo PERSONALIZADO) exigen
      // materiales. Los gabinetes de catálogo (tipo GABINETE) no pasan por aquí.
      if (!Array.isArray(materialIds) || materialIds.length === 0) {
        throw errorPedido(MENSAJES_STOCK.materialRequerido);
      }

      const tieneColorId = typeof colorId === 'string' && colorId.length > 0;
      const tieneDatosColor = [
        colorId,
        item.configuracion.color,
        item.configuracion.colorNombre,
        codigoPantone,
        item.configuracion.colorHex,
        item.configuracion.codigoHex,
        item.configuracion.hex,
      ].some((valor) => valor !== undefined && valor !== null && valor !== '');

      if (colorId != null && !tieneColorId) {
        throw errorPedido('El identificador del color no es válido.');
      }
      if (!tieneColorId && tieneDatosColor) {
        throw errorPedido(
          'Volvé a seleccionar un color Pantone válido antes de realizar el pedido.',
        );
      }
      if (
        codigoPantone != null &&
        !esCodigoPantoneSolidCoated(codigoPantone)
      ) {
        throw errorPedido('El código debe pertenecer a Pantone Solid Coated (C).');
      }
    }
  }
}

async function crearPedido(req, res) {
  const { cliente, items, metodoPago } = req.body || {};

  try {
    validarCliente(cliente);
    validarItems(items);

    // Solo se admite el medio de pago simulado.
    if (metodoPago !== 'SIMULADO') {
      throw errorPedido('El método de pago no es válido.');
    }

    const usuarioId = obtenerUsuarioId(req);

    const codigoSeguimiento = crypto.randomBytes(24).toString('hex');
    const codigoPedido = generarCodigoPedido();

    const resultado = await AppDataSource.transaction(
      async (manager) => {
        const pedidoRepo = manager.getRepository('pedido');
        const detalleRepo = manager.getRepository('detallepedido');
        const gabineteRepo = manager.getRepository('gabinete');
        const materialRepo = manager.getRepository('material');
        const tamanoRepo = manager.getRepository('tamanoconfigurador');
        const colorRepo = manager.getRepository('colorconfigurador');
        const movimientoRepo = manager.getRepository('inventariomovimiento');

        const consumos = new Map();
        const detallesPreparados = [];
        let subtotal = 0;

        const agregarConsumo = (entidad, articuloId, cantidad) => {
          const clave = `${entidad}:${articuloId}`;
          const actual = consumos.get(clave);

          if (actual) {
            actual.cantidad += cantidad;
          } else {
            consumos.set(clave, {
              entidad,
              articuloId,
              cantidad,
              articulo: null,
            });
          }
        };

        // Primero se validan los artículos y se calculan los precios.
        // Todavía no se modifica el stock.
        for (const item of items) {
          const cantidad = Number(item.cantidad);
          let nombreArticulo;
          let precioUnitario;
          let gabineteId = null;
          let configuracion = null;

          if (item.tipo === 'GABINETE') {
            const gabinete = await gabineteRepo.findOne({
              where: { id: item.gabineteId, activo: true },
            });

            if (!gabinete) {
              throw errorPedido(
                'Uno de los gabinetes ya no está disponible.',
                409,
              );
            }

            nombreArticulo = gabinete.nombre;
            precioUnitario = Number(gabinete.costoUnitario);
            gabineteId = gabinete.id;

            agregarConsumo('gabinete', gabinete.id, cantidad);
          } else {
            const config = item.configuracion;
            // validarItems ya comprobó que el tamaño es un identificador válido.
            const tamanoId = config.tamanoId ?? config.tamano;

            const tamano = await tamanoRepo.findOne({
              where: { codigo: tamanoId, activo: true },
            });

            if (!tamano) {
              throw errorPedido(
                'El tamaño seleccionado ya no está disponible.',
                409,
              );
            }

            let colorSeleccionado = null;
            if (config.colorId) {
              colorSeleccionado = await colorRepo.findOneBy({
                id: config.colorId,
                activo: true,
              });
              if (
                !colorSeleccionado ||
                !esCodigoPantoneSolidCoated(colorSeleccionado.codigoPantone)
              ) {
                throw errorPedido(
                  'El color seleccionado está inactivo o no tiene un código Pantone válido.',
                  409,
                );
              }
              if (
                config.codigoPantone != null &&
                normalizarCodigoPantone(config.codigoPantone) !==
                  colorSeleccionado.codigoPantone
              ) {
                throw errorPedido(
                  'El código Pantone del color cambió. Actualizá la configuración.',
                  409,
                );
              }
            }

            const materialIds = Array.isArray(config.materialIds)
              ? config.materialIds
              : [];

            const accesorioIds = Array.isArray(config.accesorioIds)
              ? config.accesorioIds
              : [];

            if (new Set(materialIds).size !== materialIds.length) {
              throw errorPedido('Hay materiales repetidos.');
            }

            if (new Set(accesorioIds).size !== accesorioIds.length) {
              throw errorPedido('Hay accesorios repetidos.');
            }

            if (materialIds.some((id) => accesorioIds.includes(id))) {
              throw errorPedido(
                'Un artículo no puede ser material y accesorio a la vez.',
              );
            }

            precioUnitario = Number(tamano.precioBase);

            for (const materialId of [...materialIds, ...accesorioIds]) {
              const material = await materialRepo.findOne({
                where: { id: materialId, activo: true },
              });

              if (!material || material.costoUnitario == null) {
                throw errorPedido(
                  'Un material o accesorio ya no está disponible.',
                  409,
                );
              }

              const esAccesorio = accesorioIds.includes(materialId);

              if (
                (esAccesorio && material.categoria !== 'ACCESORIO') ||
                (!esAccesorio && material.categoria === 'ACCESORIO')
              ) {
                throw errorPedido('La categoría de un artículo no coincide.');
              }

              precioUnitario += Number(material.costoUnitario);
              agregarConsumo('material', material.id, cantidad);
            }

            // Se conserva la configuración como copia del momento de compra.
            // No se usa el ID temporal config-... como gabineteId.
            const configuracionSinColorLegacy = Object.fromEntries(
              Object.entries(config).filter(
                ([campo]) =>
                  ![
                    'color',
                    'colorHex',
                    'codigoHex',
                    'hex',
                    'colorId',
                    'colorNombre',
                    'codigoPantone',
                  ].includes(campo),
              ),
            );
            configuracion = {
              ...configuracionSinColorLegacy,
              tamanoId,
              materialIds,
              accesorioIds,
              ...(colorSeleccionado && {
                colorId: colorSeleccionado.id,
                colorNombre: colorSeleccionado.nombre,
                codigoPantone: colorSeleccionado.codigoPantone,
              }),
            };

            nombreArticulo =
              `Gabinete personalizado - ${config.tamanoNombre || tamano.nombre}`;
          }

          precioUnitario = numero(precioUnitario);
          const totalDetalle = numero(precioUnitario * cantidad);
          subtotal = numero(subtotal + totalDetalle);

          detallesPreparados.push({
            gabineteId,
            tipo: item.tipo,
            nombreArticulo,
            cantidad,
            precioUnitario,
            subtotal: totalDetalle,
            configuracion,
          });
        }

        // Se bloquean las filas de inventario en un orden estable.
        const consumosOrdenados = [...consumos.values()].sort(
          compararParaBloqueo,
        );

        for (const consumo of consumosOrdenados) {
          const articuloRepo =
            consumo.entidad === 'gabinete' ? gabineteRepo : materialRepo;

          consumo.articulo = await articuloRepo.findOne({
            where: { id: consumo.articuloId },
            lock: { mode: 'pessimistic_write' },
          });

          if (!consumo.articulo || !consumo.articulo.activo) {
            throw errorPedido(
              'Un artículo dejó de estar disponible.',
              409,
            );
          }

          if (Number(consumo.articulo.stockActual) < consumo.cantidad) {
            throw errorPedido(
              `Stock insuficiente para ${consumo.articulo.nombre}.`,
              409,
            );
          }
        }

        // Se crea el pedido y sus detalles dentro de la misma transacción.
        const pedido = pedidoRepo.create({
          codigoPedido,
          usuarioId,
          clienteNombre: cliente.nombre.trim(),
          clienteEmail: cliente.email.trim().toLowerCase(),
          clienteTelefono: cliente.telefono?.trim() || null,
          direccionEnvio: cliente.direccionEnvio.trim(),
          localidad: cliente.localidad.trim(),
          provincia: cliente.provincia.trim(),
          codigoPostal: cliente.codigoPostal?.trim() || null,
          subtotal,
          costoEnvio: 0,
          total: subtotal,
          // Todo pedido nuevo empieza sin técnico: queda PENDIENTE hasta que
          // el ADMIN le asigne uno (ahí pasa a EN_PREPARACION).
          estado: ESTADO_INICIAL_PEDIDO,
          estadoPago: 'PAGADO',
          metodoPago: 'SIMULADO',
          codigoSeguimientoHash: hashSeguimiento(codigoSeguimiento),
        });

        const pedidoGuardado = await pedidoRepo.save(pedido);

        await registrarNotificacion(
          {
            tipoEvento: 'NUEVO_PEDIDO',
            titulo: 'Nuevo pedido recibido',
            resumen: `El cliente ${pedidoGuardado.clienteNombre} realizó el pedido ${pedidoGuardado.codigoPedido}.`,
            recursoTipo: 'PEDIDO',
            recursoId: pedidoGuardado.id,
            claveEvento: `PEDIDO:${pedidoGuardado.codigoPedido}`,
          },
          manager,
        );

        for (const detalle of detallesPreparados) {
          await detalleRepo.save(
            detalleRepo.create({
              ...detalle,
              pedidoId: pedidoGuardado.id,
              configuracion: detalle.configuracion
                ? JSON.stringify(detalle.configuracion)
                : null,
            }),
          );
        }

        // Descuento de stock y movimientos en la misma transacción.
        for (const consumo of consumosOrdenados) {
          const articulo = consumo.articulo;
          const stockAnterior = Number(articulo.stockActual);
          const stockNuevo = stockAnterior - consumo.cantidad;

          const articuloRepo =
            consumo.entidad === 'gabinete' ? gabineteRepo : materialRepo;

          // UPDATE directo con el stock leído bajo bloqueo. Evita que save()
          // compare contra una lectura anterior de la transacción y omita
          // el UPDATE si el stock cambió entre ambas lecturas.
          await articuloRepo.update(
            { id: articulo.id },
            { stockActual: stockNuevo },
          );

          const movimiento = await movimientoRepo.save(
            movimientoRepo.create({
              tipo: 'SALIDA',
              cantidad: consumo.cantidad,
              motivo: 'Pedido realizado',
              referencia: `PEDIDO:${codigoPedido}:SALIDA`,
              usuarioId: usuarioId || null,
              gabineteId:
                consumo.entidad === 'gabinete' ? articulo.id : null,
              materialId:
                consumo.entidad === 'material' ? articulo.id : null,
            }),
          );
          await registrarEventosInventario({
            manager,
            entidad: consumo.entidad,
            articulo,
            stockAnterior,
            stockNuevo,
            movimiento,
          });
        }

        return {
          id: pedidoGuardado.id,
          codigoPedido,
          estado: pedidoGuardado.estado,
          estadoPago: pedidoGuardado.estadoPago,
          subtotal,
          costoEnvio: 0,
          total: subtotal,
          detalles: detallesPreparados,
        };
      },
    );

    return res.status(201).json({
      mensaje: 'Pedido creado correctamente.',
      pedido: resultado,
      codigoSeguimiento,
    });
  } catch (error) {
    console.error('Error al crear pedido:', error);

    return res.status(error.status || 500).json({
      error:
        error.status
          ? error.message
          : 'No se pudo crear el pedido.',
    });
  }
}

async function obtenerMisPedidos(req, res) {
  try {
    const usuarioId = obtenerUsuarioId(req);

    if (!usuarioId) {
      return res.status(401).json({ error: 'Sesión no válida.' });
    }

    const pedidos = await AppDataSource.getRepository('pedido').find({
      where: { usuarioId },
      relations: { detalles: true },
      order: { createdAt: 'DESC' },
    });

    // El técnico asignado es un dato interno: no se expone al cliente.
    return res.json(pedidos.map(({ tecnicoId, ...resto }) => resto));
  } catch (error) {
    console.error('Error al listar pedidos del cliente:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los pedidos.' });
  }
}

async function obtenerPedidoPorSeguimiento(req, res) {
  const codigoPedido = String(req.query.codigoPedido || '').trim();
  const codigoSeguimiento = String(req.query.codigoSeguimiento || '').trim();

  if (!codigoPedido || !codigoSeguimiento) {
    return res.status(400).json({
      error: 'Ingresá el número de pedido y el código de seguimiento.',
    });
  }

  try {
    const pedidoRepo = AppDataSource.getRepository('pedido');

    const pedido = await pedidoRepo.findOne({
      where: {
        codigoPedido,
        codigoSeguimientoHash: hashSeguimiento(codigoSeguimiento),
      },
      relations: { detalles: true },
    });

    if (!pedido) {
      return res.status(404).json({
        error: 'No se encontró el pedido con esos datos.',
      });
    }

    // No se devuelve el hash del código privado.
    delete pedido.codigoSeguimientoHash;
    // El técnico asignado es un dato interno: no se expone en el seguimiento.
    delete pedido.tecnicoId;

    return res.json(pedido);
  } catch (error) {
    console.error('Error al consultar seguimiento:', error);
    return res.status(500).json({ error: 'No se pudo consultar el pedido.' });
  }
}

async function listarPedidos(req, res) {
  try {
    const pedidos = await AppDataSource.getRepository('pedido').find({
      relations: RELACIONES_PEDIDO_ADMIN,
      select: SELECT_PEDIDO_ADMIN,
      order: { createdAt: 'DESC' },
    });

    return res.json(pedidos);
  } catch (error) {
    console.error('Error al listar pedidos:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los pedidos.' });
  }
}

// Técnicos activos que se pueden elegir en el selector. Cada uno incluye
// `pedidoActivoId`: el pedido EN_PREPARACION/ENVIADO que ya tiene (o null si
// está libre). Es solo informativo para la interfaz: la regla real se valida
// al asignar.
async function listarTecnicosDisponibles(req, res) {
  try {
    const tecnicos = await AppDataSource.getRepository('usuario').find({
      where: { rol: ROL_TECNICO, activo: true },
      select: { id: true, nombre: true, apellido: true, email: true },
      order: { apellido: 'ASC', nombre: 'ASC' },
    });

    const pedidosActivos = tecnicos.length
      ? await AppDataSource.getRepository('pedido').find({
          where: {
            tecnicoId: In(tecnicos.map((tecnico) => tecnico.id)),
            estado: In(ESTADOS_PEDIDO_ACTIVOS),
          },
          select: { id: true, tecnicoId: true },
        })
      : [];

    const pedidoActivoPorTecnico = new Map(
      pedidosActivos.map((pedido) => [pedido.tecnicoId, pedido.id]),
    );

    return res.json(
      tecnicos.map((tecnico) => ({
        ...tecnico,
        pedidoActivoId: pedidoActivoPorTecnico.get(tecnico.id) ?? null,
      })),
    );
  } catch (error) {
    console.error('Error al listar técnicos disponibles:', error);
    return res.status(500).json({ error: 'No se pudieron obtener los técnicos.' });
  }
}

// Asigna o reasigna un técnico a un pedido.
//   - PENDIENTE      -> EN_PREPARACION (asignación inicial).
//   - EN_PREPARACION -> conserva el estado (reasignación).
//   - ENVIADO        -> conserva el estado (reasignación).
//   - ENTREGADO      -> no se puede: conserva su técnico como historial.
//
// Concurrencia: se bloquea la fila del pedido y después la del técnico
// (pessimistic_write). Toda asignación al mismo técnico (y su desactivación)
// pasa por ese bloqueo, así que dos pedidos no pueden quedar activos a la vez
// para un mismo técnico aunque lleguen dos solicitudes simultáneas.
async function asignarTecnicoPedido(req, res) {
  const { tecnicoId } = req.body || {};

  if (!esIdValido(tecnicoId)) {
    return res.status(400).json({ error: 'Seleccioná un técnico válido.' });
  }

  try {
    const pedidoActualizado = await AppDataSource.transaction(
      async (manager) => {
        const pedidoRepo = manager.getRepository('pedido');
        const usuarioRepo = manager.getRepository('usuario');

        const pedido = await pedidoRepo.findOne({
          where: { id: req.params.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!pedido) {
          throw errorPedido('No se encontró el pedido.', 404);
        }

        if (pedido.estado === 'ENTREGADO') {
          throw errorPedido(
            'No se puede asignar un técnico a un pedido entregado.',
            409,
          );
        }

        if (!ESTADOS_ASIGNABLES.includes(pedido.estado)) {
          throw errorPedido(
            'El pedido está en un estado que no admite asignar técnico.',
            409,
          );
        }

        if (pedido.tecnicoId === tecnicoId) {
          throw errorPedido('El pedido ya está asignado a ese técnico.', 409);
        }

        // Se bloquea la fila del técnico: serializa asignaciones y
        // desactivaciones sobre la misma cuenta.
        const tecnico = await usuarioRepo.findOne({
          where: { id: tecnicoId, rol: ROL_TECNICO },
          select: { id: true, activo: true },
          lock: { mode: 'pessimistic_write' },
        });

        if (!tecnico) {
          throw errorPedido('El técnico seleccionado no existe.', 400);
        }

        if (!tecnico.activo) {
          throw errorPedido(
            'El técnico está desactivado y no puede recibir pedidos.',
            409,
          );
        }

        const pedidosActivos = await contarPedidosActivosDeTecnico(
          manager,
          tecnico.id,
          pedido.id,
        );

        if (pedidosActivos > 0) {
          throw errorPedido(
            'El técnico ya tiene un pedido activo. Podrá recibir otro cuando lo entregue.',
            409,
          );
        }

        // UPDATE directo: solo cambian tecnicoId y, si estaba PENDIENTE, el estado.
        await pedidoRepo.update(
          { id: pedido.id },
          {
            tecnicoId: tecnico.id,
            estado:
              pedido.estado === 'PENDIENTE' ? 'EN_PREPARACION' : pedido.estado,
          },
        );

        return pedidoRepo.findOne({
          where: { id: pedido.id },
          relations: RELACIONES_PEDIDO_ADMIN,
          select: SELECT_PEDIDO_ADMIN,
        });
      },
    );

    return res.json({
      mensaje: 'Técnico asignado correctamente.',
      pedido: pedidoActualizado,
    });
  } catch (error) {
    console.error('Error al asignar técnico al pedido:', error);

    return res.status(error.status || 500).json({
      error: error.status
        ? error.message
        : 'No se pudo asignar el técnico al pedido.',
    });
  }
}

// Quita el técnico de un pedido. Solo se permite mientras está
// EN_PREPARACION (vuelve a PENDIENTE). Un pedido ENVIADO se reasigna a otro
// técnico, y uno ENTREGADO conserva su técnico como historial.
async function desasignarTecnicoPedido(req, res) {
  try {
    const pedidoActualizado = await AppDataSource.transaction(
      async (manager) => {
        const pedidoRepo = manager.getRepository('pedido');

        const pedido = await pedidoRepo.findOne({
          where: { id: req.params.id },
          lock: { mode: 'pessimistic_write' },
        });

        if (!pedido) {
          throw errorPedido('No se encontró el pedido.', 404);
        }

        if (pedido.estado === 'ENTREGADO') {
          throw errorPedido(
            'No se puede desasignar un pedido entregado: conserva su técnico como historial.',
            409,
          );
        }

        if (!pedido.tecnicoId) {
          throw errorPedido('El pedido no tiene un técnico asignado.', 409);
        }

        if (pedido.estado === 'ENVIADO') {
          throw errorPedido(
            'No se puede desasignar un pedido enviado. Reasignalo a otro técnico.',
            409,
          );
        }

        if (pedido.estado !== 'EN_PREPARACION') {
          throw errorPedido(
            'El pedido está en un estado que no admite desasignar técnico.',
            409,
          );
        }

        await pedidoRepo.update(
          { id: pedido.id },
          { tecnicoId: null, estado: 'PENDIENTE' },
        );

        return pedidoRepo.findOne({
          where: { id: pedido.id },
          relations: RELACIONES_PEDIDO_ADMIN,
          select: SELECT_PEDIDO_ADMIN,
        });
      },
    );

    return res.json({
      mensaje: 'Técnico desasignado. El pedido volvió a Pendiente.',
      pedido: pedidoActualizado,
    });
  } catch (error) {
    console.error('Error al desasignar técnico del pedido:', error);

    return res.status(error.status || 500).json({
      error: error.status
        ? error.message
        : 'No se pudo desasignar el técnico del pedido.',
    });
  }
}

module.exports = {
  crearPedido,
  listarPedidos,
  obtenerMisPedidos,
  obtenerPedidoPorSeguimiento,
  listarTecnicosDisponibles,
  asignarTecnicoPedido,
  desasignarTecnicoPedido,
};