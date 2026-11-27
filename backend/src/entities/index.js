const { EntitySchema } = require('typeorm');
const compatibilidadEntities = require('./compatibilidad.entities');

const id = { type: 'varchar', length: 191, primary: true, generated: 'uuid' };
const createdAt = { type: 'datetime', precision: 3, createDate: true, default: () => 'CURRENT_TIMESTAMP(3)' };
const updatedAt = { type: 'datetime', precision: 3, updateDate: true, default: () => 'CURRENT_TIMESTAMP(3)', onUpdate: 'CURRENT_TIMESTAMP(3)' };
const dinero = { type: 'decimal', precision: 10, scale: 2 };

const Usuario = new EntitySchema({
  name: 'usuario',
  tableName: 'usuario',
  columns: {
    id,
    nombre: { type: 'varchar', length: 191 },
    apellido: { type: 'varchar', length: 191 },
    email: { type: 'varchar', length: 191, unique: true },
    passwordHash: { type: 'varchar', length: 191 },
    telefono: { type: 'varchar', length: 191, nullable: true },
    fechaRegistro: { type: 'datetime', precision: 3, createDate: true, default: () => 'CURRENT_TIMESTAMP(3)' },
    emailVerificado: { type: 'boolean', default: false },
    // CAMBIO: se agrega TECNICO al enum y la columna activo (ver migración 1793300000000)
    rol: { type: 'enum', enum: ['CLIENTE', 'ADMIN', 'TECNICO'], default: 'CLIENTE' },
    activo: { type: 'boolean', default: true },
  },
  relations: {
    carrito: { type: 'one-to-one', target: 'carrito', inverseSide: 'usuario' },
    disenoguardado: { type: 'one-to-many', target: 'disenoguardado', inverseSide: 'usuario' },
    inventariomovimiento: { type: 'one-to-many', target: 'inventariomovimiento', inverseSide: 'usuario' },
    pedidos: { type: 'one-to-many', target: 'pedido', inverseSide: 'usuario' },
    notificacionlecturas: {
      type: 'one-to-many',
      target: 'notificacionlectura',
      inverseSide: 'administrador',
    },
  },
});

const Carrito = new EntitySchema({
  name: 'carrito',
  tableName: 'carrito',
  columns: {
    id,
    usuarioId: { type: 'varchar', length: 191, unique: true },
    createdAt,
    updatedAt,
  },
  relations: {
    usuario: {
      type: 'one-to-one',
      target: 'usuario',
      joinColumn: { name: 'usuarioId' },
      onDelete: 'CASCADE',
      inverseSide: 'carrito',
    },
    itemcarrito: { type: 'one-to-many', target: 'itemcarrito', inverseSide: 'carrito' },
  },
});

const ItemCarrito = new EntitySchema({
  name: 'itemcarrito',
  tableName: 'itemcarrito',
  columns: {
    id,
    carritoId: { type: 'varchar', length: 191 },
    gabineteId: { type: 'varchar', length: 191, nullable: true },
    disenoGuardadoId: { type: 'varchar', length: 191, nullable: true },
    cantidad: { type: 'int', default: 1 },
    precioUnitario: dinero,
    createdAt,
    updatedAt,
  },
  relations: {
    carrito: {
      type: 'many-to-one',
      target: 'carrito',
      joinColumn: { name: 'carritoId' },
      onDelete: 'CASCADE',
      inverseSide: 'itemcarrito',
    },
    disenoguardado: {
      type: 'many-to-one',
      target: 'disenoguardado',
      joinColumn: { name: 'disenoGuardadoId' },
      nullable: true,
      inverseSide: 'itemcarrito',
    },
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      nullable: true,
      inverseSide: 'itemcarrito',
    },
  },
});

// Diseños PERSONALES guardados por cada cliente (no es el catálogo de diseños visuales).
const DisenoGuardado = new EntitySchema({
  name: 'disenoguardado',
  tableName: 'disenoguardado',
  columns: {
    id,
    nombre: { type: 'varchar', length: 120 },
    descripcion: { type: 'text', nullable: true },
    configuracion: { type: 'longtext' },
    createdAt,
    updatedAt,
    usuarioId: { type: 'varchar', length: 191 },
  },
  relations: {
    usuario: {
      type: 'many-to-one',
      target: 'usuario',
      joinColumn: { name: 'usuarioId' },
      onDelete: 'CASCADE',
      inverseSide: 'disenoguardado',
    },
    itemcarrito: { type: 'one-to-many', target: 'itemcarrito', inverseSide: 'disenoguardado' },
  },
});

const Gabinete = new EntitySchema({
  name: 'gabinete',
  tableName: 'gabinete',
  columns: {
    id,
    nombre: { type: 'varchar', length: 150 },
    marca: { type: 'varchar', length: 150 },
    costoUnitario: dinero,
    stockActual: { type: 'int', default: 0 },
    stockMinimo: { type: 'int', default: 0 },
    createdAt,
    updatedAt,
    activo: { type: 'boolean', default: true },
    formato: { type: 'enum', enum: ['ATX', 'MICRO_ATX', 'ITX'] },
    materialChasis: { type: 'enum', enum: ['ACERO', 'ALUMINIO'] },
    panel: { type: 'enum', enum: ['VIDRIO_TEMPLADO', 'ACRILICO', 'MALLADO'] },
    tamano: { type: 'enum', enum: ['FULL_TOWER', 'MID_TOWER', 'MINI_TOWER'] },
    categoriaId: { type: 'varchar', length: 191, nullable: true },
    imagen: { type: 'longblob', nullable: true },
  },
  relations: {
    categoria: {
      type: 'many-to-one',
      target: 'CategoriaProducto',
      joinColumn: { name: 'categoriaId' },
      onDelete: 'SET NULL',
      nullable: true,
      inverseSide: 'productos',
    },
    inventariomovimiento: { type: 'one-to-many', target: 'inventariomovimiento', inverseSide: 'gabinete' },
    itemcarrito: { type: 'one-to-many', target: 'itemcarrito', inverseSide: 'gabinete' },
    perfilTecnico: {
      type: 'one-to-one',
      target: 'PerfilTecnicoGabinete',
      inverseSide: 'gabinete',
    },
    formatosMotherboard: {
      type: 'one-to-many',
      target: 'GabineteFormatoMotherboard',
      inverseSide: 'gabinete',
    },
    formatosFuente: {
      type: 'one-to-many',
      target: 'GabineteFormatoFuente',
      inverseSide: 'gabinete',
    },
    posicionesMontaje: {
      type: 'one-to-many',
      target: 'PosicionMontajeGabinete',
      inverseSide: 'gabinete',
    },
    equipamientoFabrica: {
      type: 'one-to-many',
      target: 'EquipamientoFabricaGabinete',
      inverseSide: 'gabinete',
    },
  },
});

const CategoriaProducto = new EntitySchema({
  name: 'CategoriaProducto',
  tableName: 'CategoriaProducto',
  columns: {
    id,
    nombre: { type: 'varchar', length: 100, unique: true },
    descripcion: { type: 'text', nullable: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  relations: {
    productos: { type: 'one-to-many', target: 'gabinete', inverseSide: 'categoria' },
  },
});

const Material = new EntitySchema({
  name: 'material',
  tableName: 'material',
  columns: {
    id,
    nombre: { type: 'varchar', length: 150 },
    codigo: { type: 'varchar', length: 50, unique: true },
    categoria: { type: 'enum', enum: ['MDF', 'MELAMINA', 'METAL', 'VIDRIO', 'ACERO', 'ACCESORIO', 'OTRO'] },
    unidadMedida: { type: 'enum', enum: ['UNIDAD', 'KG', 'M', 'M2', 'CM', 'LATA', 'BOLSA'] },
    stockActual: { type: 'int', default: 0 },
    stockMinimo: { type: 'int', default: 0 },
    costoUnitario: { ...dinero, nullable: true },
    descripcion: { type: 'text', nullable: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  relations: {
    inventariomovimiento: { type: 'one-to-many', target: 'inventariomovimiento', inverseSide: 'material' },
  },
});

const CategoriaAccesorio = new EntitySchema({
  name: 'CategoriaAccesorio',
  tableName: 'categoriaaccesorio',
  columns: {
    id,
    nombre: { type: 'varchar', length: 100, unique: true },
    descripcion: { type: 'text', nullable: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  relations: {
    accesorios: {
      type: 'one-to-many',
      target: 'Accesorio',
      inverseSide: 'categoria',
    },
    posicionesMontaje: {
      type: 'one-to-many',
      target: 'PosicionMontajeGabinete',
      inverseSide: 'categoriaAccesorio',
    },
  },
});

const Accesorio = new EntitySchema({
  name: 'Accesorio',
  tableName: 'accesorio',
  columns: {
    id,
    nombre: { type: 'varchar', length: 150 },
    descripcion: { type: 'text', nullable: true },
    categoriaId: { type: 'varchar', length: 191 },
    costoUnitario: dinero,
    precioVenta: dinero,
    stockActual: { type: 'int', default: 0 },
    stockMinimo: { type: 'int', default: 0 },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  indices: [
    { name: 'IDX_accesorio_categoriaId', columns: ['categoriaId'] },
  ],
  relations: {
    categoria: {
      type: 'many-to-one',
      target: 'CategoriaAccesorio',
      joinColumn: { name: 'categoriaId' },
      onDelete: 'RESTRICT',
      inverseSide: 'accesorios',
    },
    inventariomovimiento: {
      type: 'one-to-many',
      target: 'inventariomovimiento',
      inverseSide: 'accesorio',
    },
  },
});

const CategoriaComponente = new EntitySchema({
  name: 'CategoriaComponente',
  tableName: 'categoriacomponente',
  columns: {
    id,
    nombre: { type: 'varchar', length: 100, unique: true },
    descripcion: { type: 'text', nullable: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  relations: {
    componentes: {
      type: 'one-to-many',
      target: 'ComponentePC',
      inverseSide: 'categoria',
    },
  },
});

const ComponentePC = new EntitySchema({
  name: 'ComponentePC',
  tableName: 'componentepc',
  columns: {
    id,
    nombre: { type: 'varchar', length: 150 },
    descripcion: { type: 'text', nullable: true },
    categoriaId: { type: 'varchar', length: 191 },
    costoUnitario: dinero,
    precioVenta: dinero,
    stockActual: { type: 'int', default: 0 },
    stockMinimo: { type: 'int', default: 0 },
    marca: { type: 'varchar', length: 150, nullable: true },
    modelo: { type: 'varchar', length: 150, nullable: true },
    especificaciones: { type: 'json', nullable: true },
    tipoComponenteId: { type: 'varchar', length: 191, nullable: true },
    versionEspecificaciones: { type: 'smallint', unsigned: true, default: 1 },
    unidadesPorPaquete: { type: 'int', unsigned: true, default: 1 },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  indices: [
    { name: 'IDX_componentepc_categoriaId', columns: ['categoriaId'] },
    { name: 'IDX_componentepc_tipoComponenteId', columns: ['tipoComponenteId'] },
  ],
  checks: [
    {
      name: 'CK_componentepc_versionEspecificaciones',
      expression: 'versionEspecificaciones > 0',
    },
    {
      name: 'CK_componentepc_unidadesPorPaquete',
      expression: 'unidadesPorPaquete > 0',
    },
  ],
  relations: {
    categoria: {
      type: 'many-to-one',
      target: 'CategoriaComponente',
      joinColumn: { name: 'categoriaId' },
      onDelete: 'RESTRICT',
      inverseSide: 'componentes',
    },
    tipoComponente: {
      type: 'many-to-one',
      target: 'TipoComponente',
      joinColumn: { name: 'tipoComponenteId' },
      onDelete: 'RESTRICT',
      nullable: true,
      inverseSide: 'componentes',
    },
    equipamientoFabrica: {
      type: 'one-to-many',
      target: 'EquipamientoFabricaGabinete',
      inverseSide: 'componentePC',
    },
    inventariomovimiento: {
      type: 'one-to-many',
      target: 'inventariomovimiento',
      inverseSide: 'componentePC',
    },
  },
});

const TamanoConfigurador = new EntitySchema({
  name: 'tamanoconfigurador',
  tableName: 'tamanoconfigurador',
  columns: {
    codigo: { type: 'varchar', length: 30, primary: true },
    nombre: { type: 'varchar', length: 50 },
    precioBase: dinero,
    altoMinCm: { type: 'int' },
    altoMaxCm: { type: 'int' },
    anchoMinCm: { type: 'int' },
    anchoMaxCm: { type: 'int' },
    profundidadMinCm: { type: 'int' },
    profundidadMaxCm: { type: 'int' },
    activo: { type: 'boolean', default: true },
  },
});

// Colores de PERSONALIZACIÓN del configurador (distintos de los atributos de los productos del catálogo).
const ColorConfigurador = new EntitySchema({
  name: 'colorconfigurador',
  tableName: 'colorconfigurador',
  columns: {
    id,
    nombre: { type: 'varchar', length: 50, unique: true },
    codigoPantone: { type: 'varchar', length: 20, nullable: true, unique: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
});

// Diseños VISUALES de gabinetes administrados desde el panel (no son los diseños personales de los clientes).
const DisenoGabinete = new EntitySchema({
  name: 'disenogabinete',
  tableName: 'disenogabinete',
  columns: {
    id,
    nombre: { type: 'varchar', length: 120, unique: true },
    descripcion: { type: 'text', nullable: true },
    // Plantilla SVG con las cuatro vistas (validada con lib/svgPlantilla.js).
    // Reemplaza a imagenFrontal/imagenIzquierda, que quedan en la tabla sin uso.
    svg: { type: 'longtext', nullable: true },
    svgNombreArchivo: { type: 'varchar', length: 255, nullable: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  relations: {
    tamanos: {
      type: 'many-to-many',
      target: 'tamanoconfigurador',
      joinTable: {
        name: 'disenogabinetetamano',
        joinColumn: { name: 'disenoId', referencedColumnName: 'id' },
        inverseJoinColumn: {
          name: 'tamanoCodigo',
          referencedColumnName: 'codigo',
        },
      },
    },
  },
});

const InventarioMovimiento = new EntitySchema({
  name: 'inventariomovimiento',
  tableName: 'inventariomovimiento',
  columns: {
    id,
    materialId: { type: 'varchar', length: 191, nullable: true },
    tipo: { type: 'enum', enum: ['ENTRADA', 'SALIDA', 'AJUSTE'] },
    cantidad: { type: 'int' },
    motivo: { type: 'varchar', length: 191, nullable: true },
    referencia: { type: 'varchar', length: 191, nullable: true },
    fecha: { type: 'datetime', precision: 3, default: () => 'CURRENT_TIMESTAMP(3)' },
    usuarioId: { type: 'varchar', length: 191, nullable: true },
    createdAt,
    gabineteId: { type: 'varchar', length: 191, nullable: true },
    accesorioId: { type: 'varchar', length: 191, nullable: true },
    componentePCId: { type: 'varchar', length: 191, nullable: true },
  },
  indices: [
    { name: 'IDX_inventariomovimiento_accesorioId', columns: ['accesorioId'] },
    { name: 'IDX_inventariomovimiento_componentePCId', columns: ['componentePCId'] },
  ],
  relations: {
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      nullable: true,
      inverseSide: 'inventariomovimiento',
    },
    material: {
      type: 'many-to-one',
      target: 'material',
      joinColumn: { name: 'materialId' },
      onDelete: 'CASCADE',
      nullable: true,
      inverseSide: 'inventariomovimiento',
    },
    accesorio: {
      type: 'many-to-one',
      target: 'Accesorio',
      joinColumn: { name: 'accesorioId' },
      onDelete: 'RESTRICT',
      nullable: true,
      inverseSide: 'inventariomovimiento',
    },
    componentePC: {
      type: 'many-to-one',
      target: 'ComponentePC',
      joinColumn: { name: 'componentePCId' },
      onDelete: 'RESTRICT',
      nullable: true,
      inverseSide: 'inventariomovimiento',
    },
    usuario: {
      type: 'many-to-one',
      target: 'usuario',
      joinColumn: { name: 'usuarioId' },
      nullable: true,
      inverseSide: 'inventariomovimiento',
    },
  },
});

const Pedido = new EntitySchema({
  name: 'pedido',
  tableName: 'pedido',
  columns: {
    id,
    codigoPedido: { type: 'varchar', length: 30, unique: true },
    usuarioId: { type: 'varchar', length: 191, nullable: true },

    // Técnico asignado por el ADMIN (usuario con rol TECNICO). Null = sin asignar.
    tecnicoId: { type: 'varchar', length: 191, nullable: true },

    // Datos del cliente guardados al realizar la compra
    clienteNombre: { type: 'varchar', length: 191 },
    clienteEmail: { type: 'varchar', length: 191 },
    clienteTelefono: { type: 'varchar', length: 50, nullable: true },

    // Datos de envío
    direccionEnvio: { type: 'varchar', length: 191 },
    localidad: { type: 'varchar', length: 100 },
    provincia: { type: 'varchar', length: 100 },
    codigoPostal: { type: 'varchar', length: 20, nullable: true },

    subtotal: dinero,
    costoEnvio: { ...dinero, default: 0 },
    total: dinero,

    // Estado del pedido (no confundir con estadoPago):
    //   PENDIENTE -> sin técnico | EN_PREPARACION -> ENVIADO -> ENTREGADO (final)
    estado: {
      type: 'enum',
      enum: ['PENDIENTE', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO'],
      default: 'PENDIENTE',
    },

    estadoPago: {
      type: 'enum',
      enum: ['PENDIENTE', 'PAGADO', 'RECHAZADO', 'REEMBOLSADO'],
      default: 'PENDIENTE',
    },

    metodoPago: { type: 'varchar', length: 50, nullable: true },

    // Se guarda el hash, nunca el código privado en texto plano
    codigoSeguimientoHash: {
      type: 'varchar',
      length: 191,
      nullable: true,
      unique: true,
    },

    createdAt,
    updatedAt,
  },
  relations: {
    usuario: {
      type: 'many-to-one',
      target: 'usuario',
      joinColumn: { name: 'usuarioId' },
      nullable: true,
      onDelete: 'SET NULL',
      inverseSide: 'pedidos',
    },
    tecnico: {
      type: 'many-to-one',
      target: 'usuario',
      joinColumn: { name: 'tecnicoId' },
      nullable: true,
      onDelete: 'SET NULL',
    },
    detalles: {
      type: 'one-to-many',
      target: 'detallepedido',
      inverseSide: 'pedido',
    },
  },
});

const DetallePedido = new EntitySchema({
  name: 'detallepedido',
  tableName: 'detallepedido',
  columns: {
    id,
    pedidoId: { type: 'varchar', length: 191 },
    gabineteId: { type: 'varchar', length: 191, nullable: true },

    tipo: {
      type: 'enum',
      enum: ['GABINETE', 'PERSONALIZADO'],
    },

    // Copia de los datos del artículo al momento de comprar
    nombreArticulo: { type: 'varchar', length: 191 },
    cantidad: { type: 'int' },
    precioUnitario: dinero,
    subtotal: dinero,

    // Configuración del gabinete personalizado en formato JSON
    configuracion: { type: 'longtext', nullable: true },
  },
  relations: {
    pedido: {
      type: 'many-to-one',
      target: 'pedido',
      joinColumn: { name: 'pedidoId' },
      onDelete: 'CASCADE',
      inverseSide: 'detalles',
    },
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      nullable: true,
      onDelete: 'SET NULL',
    },
  },
});

const Notificacion = new EntitySchema({
  name: 'notificacion',
  tableName: 'notificacion',
  columns: {
    id,
    tipoEvento: { type: 'varchar', length: 50 },
    titulo: { type: 'varchar', length: 191 },
    resumen: { type: 'text' },
    createdAt,
    recursoTipo: { type: 'varchar', length: 50, nullable: true },
    recursoId: { type: 'varchar', length: 191, nullable: true },
    claveEvento: { type: 'varchar', length: 191 },
  },
  uniques: [
    { name: 'UQ_notificacion_claveEvento', columns: ['claveEvento'] },
  ],
  indices: [
    { name: 'IDX_notificacion_createdAt', columns: ['createdAt'] },
  ],
  relations: {
    lecturas: {
      type: 'one-to-many',
      target: 'notificacionlectura',
      inverseSide: 'notificacion',
    },
  },
});

const NotificacionLectura = new EntitySchema({
  name: 'notificacionlectura',
  tableName: 'notificacionlectura',
  columns: {
    id,
    notificacionId: { type: 'varchar', length: 191 },
    administradorId: { type: 'varchar', length: 191 },
    leidaEn: {
      type: 'datetime',
      precision: 3,
      default: () => 'CURRENT_TIMESTAMP(3)',
    },
  },
  uniques: [
    {
      name: 'UQ_notificacionlectura_notificacion_administrador',
      columns: ['notificacionId', 'administradorId'],
    },
  ],
  indices: [
    {
      name: 'IDX_notificacionlectura_administradorId',
      columns: ['administradorId'],
    },
  ],
  relations: {
    notificacion: {
      type: 'many-to-one',
      target: 'notificacion',
      joinColumn: { name: 'notificacionId' },
      onDelete: 'CASCADE',
      inverseSide: 'lecturas',
    },
    administrador: {
      type: 'many-to-one',
      target: 'usuario',
      joinColumn: { name: 'administradorId' },
      onDelete: 'CASCADE',
      inverseSide: 'notificacionlecturas',
    },
  },
});

module.exports = [
  Usuario,
  Carrito,
  ItemCarrito,
  DisenoGuardado,
  Gabinete,
  CategoriaProducto,
  Material,
  CategoriaAccesorio,
  Accesorio,
  CategoriaComponente,
  ComponentePC,
  TamanoConfigurador,
  ColorConfigurador,
  DisenoGabinete,
  InventarioMovimiento,
  Pedido,
  DetallePedido,
  Notificacion,
  NotificacionLectura,
  ...compatibilidadEntities,
];
