const { EntitySchema } = require('typeorm');

const id = { type: 'varchar', length: 191, primary: true, generated: 'uuid' };
const createdAt = {
  type: 'datetime',
  precision: 3,
  createDate: true,
  default: () => 'CURRENT_TIMESTAMP(3)',
};
const updatedAt = {
  type: 'datetime',
  precision: 3,
  updateDate: true,
  default: () => 'CURRENT_TIMESTAMP(3)',
  onUpdate: 'CURRENT_TIMESTAMP(3)',
};

const TipoComponente = new EntitySchema({
  name: 'TipoComponente',
  tableName: 'tipocomponente',
  columns: {
    id,
    codigo: { type: 'varchar', length: 40 },
    nombre: { type: 'varchar', length: 100 },
    descripcion: { type: 'text', nullable: true },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  uniques: [
    { name: 'UQ_tipocomponente_codigo', columns: ['codigo'] },
  ],
  relations: {
    componentes: {
      type: 'one-to-many',
      target: 'ComponentePC',
      inverseSide: 'tipoComponente',
    },
    posicionesMontaje: {
      type: 'one-to-many',
      target: 'PosicionMontajeGabinete',
      inverseSide: 'tipoComponente',
    },
    equipamientosFabrica: {
      type: 'one-to-many',
      target: 'EquipamientoFabricaGabinete',
      inverseSide: 'tipoComponente',
    },
  },
});

const PerfilTecnicoGabinete = new EntitySchema({
  name: 'PerfilTecnicoGabinete',
  tableName: 'perfiltecnicogabinete',
  columns: {
    gabineteId: { type: 'varchar', length: 191, primary: true },
    altoInteriorMm: { type: 'int', unsigned: true, nullable: true },
    anchoInteriorMm: { type: 'int', unsigned: true, nullable: true },
    profundidadInteriorMm: { type: 'int', unsigned: true, nullable: true },
    gpuLongitudMaxMm: { type: 'int', unsigned: true, nullable: true },
    gpuAlturaMaxMm: { type: 'int', unsigned: true, nullable: true },
    gpuGrosorMaxSlots: {
      type: 'decimal',
      precision: 5,
      scale: 2,
      unsigned: true,
      nullable: true,
    },
    coolerAlturaMaxMm: { type: 'int', unsigned: true, nullable: true },
    fuenteLongitudMaxMm: { type: 'int', unsigned: true, nullable: true },
    revisionTecnica: { type: 'varchar', length: 50, nullable: true },
    createdAt,
    updatedAt,
  },
  relations: {
    gabinete: {
      type: 'one-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      onDelete: 'CASCADE',
      inverseSide: 'perfilTecnico',
    },
  },
});

const GabineteFormatoMotherboard = new EntitySchema({
  name: 'GabineteFormatoMotherboard',
  tableName: 'gabineteformatomotherboard',
  columns: {
    gabineteId: { type: 'varchar', length: 191, primary: true },
    formatoCode: { type: 'varchar', length: 30, primary: true },
  },
  indices: [
    {
      name: 'IDX_gabineteformatomotherboard_formato',
      columns: ['formatoCode'],
    },
  ],
  relations: {
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      onDelete: 'CASCADE',
      inverseSide: 'formatosMotherboard',
    },
  },
});

const GabineteFormatoFuente = new EntitySchema({
  name: 'GabineteFormatoFuente',
  tableName: 'gabineteformatofuente',
  columns: {
    gabineteId: { type: 'varchar', length: 191, primary: true },
    formatoCode: { type: 'varchar', length: 30, primary: true },
  },
  indices: [
    {
      name: 'IDX_gabineteformatofuente_formato',
      columns: ['formatoCode'],
    },
  ],
  relations: {
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      onDelete: 'CASCADE',
      inverseSide: 'formatosFuente',
    },
  },
});

const PosicionMontajeGabinete = new EntitySchema({
  name: 'PosicionMontajeGabinete',
  tableName: 'posicionmontajegabinete',
  columns: {
    id,
    gabineteId: { type: 'varchar', length: 191 },
    nombre: { type: 'varchar', length: 150 },
    ubicacion: {
      type: 'enum',
      enum: ['FRONTAL', 'SUPERIOR', 'TRASERA', 'LATERAL', 'INTERIOR'],
    },
    tipoElemento: {
      type: 'enum',
      enum: ['COMPONENTE', 'ACCESORIO'],
    },
    tipoComponenteId: { type: 'varchar', length: 191, nullable: true },
    categoriaAccesorioId: { type: 'varchar', length: 191, nullable: true },
    medidaMontaje: { type: 'varchar', length: 50, nullable: true },
    cantidadMaxima: { type: 'int', unsigned: true },
    slotSvgId: { type: 'varchar', length: 191 },
    createdAt,
    updatedAt,
  },
  indices: [
    {
      name: 'IDX_posicionmontajegabinete_gabinete',
      columns: ['gabineteId'],
    },
    {
      name: 'IDX_posicionmontajegabinete_tipoComponente',
      columns: ['tipoComponenteId'],
    },
    {
      name: 'IDX_posicionmontajegabinete_categoriaAccesorio',
      columns: ['categoriaAccesorioId'],
    },
  ],
  checks: [
    {
      name: 'CK_posicionmontajegabinete_elemento',
      expression:
        "(tipoElemento = 'COMPONENTE' AND tipoComponenteId IS NOT NULL AND categoriaAccesorioId IS NULL) OR (tipoElemento = 'ACCESORIO' AND categoriaAccesorioId IS NOT NULL AND tipoComponenteId IS NULL)",
    },
    {
      name: 'CK_posicionmontajegabinete_cantidad',
      expression: 'cantidadMaxima > 0',
    },
  ],
  relations: {
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      onDelete: 'CASCADE',
      inverseSide: 'posicionesMontaje',
    },
    tipoComponente: {
      type: 'many-to-one',
      target: 'TipoComponente',
      joinColumn: { name: 'tipoComponenteId' },
      nullable: true,
      onDelete: 'RESTRICT',
      inverseSide: 'posicionesMontaje',
    },
    categoriaAccesorio: {
      type: 'many-to-one',
      target: 'CategoriaAccesorio',
      joinColumn: { name: 'categoriaAccesorioId' },
      nullable: true,
      onDelete: 'RESTRICT',
      inverseSide: 'posicionesMontaje',
    },
    equipamientoFabrica: {
      type: 'one-to-many',
      target: 'EquipamientoFabricaGabinete',
      inverseSide: 'posicionMontaje',
    },
  },
});

const EquipamientoFabricaGabinete = new EntitySchema({
  name: 'EquipamientoFabricaGabinete',
  tableName: 'equipamientofabricagabinete',
  columns: {
    id,
    gabineteId: { type: 'varchar', length: 191 },
    tipoComponenteId: { type: 'varchar', length: 191 },
    componentePCId: { type: 'varchar', length: 191, nullable: true },
    posicionMontajeId: { type: 'varchar', length: 191, nullable: true },
    nombreSnapshot: { type: 'varchar', length: 150 },
    marcaSnapshot: { type: 'varchar', length: 150, nullable: true },
    modeloSnapshot: { type: 'varchar', length: 150, nullable: true },
    especificacionesSnapshot: { type: 'json' },
    cantidadFisica: { type: 'int', unsigned: true },
    createdAt,
    updatedAt,
  },
  indices: [
    {
      name: 'IDX_equipamientofabrica_gabinete',
      columns: ['gabineteId'],
    },
    {
      name: 'IDX_equipamientofabrica_tipo',
      columns: ['tipoComponenteId'],
    },
    {
      name: 'IDX_equipamientofabrica_componente',
      columns: ['componentePCId'],
    },
    {
      name: 'IDX_equipamientofabrica_posicion',
      columns: ['posicionMontajeId'],
    },
  ],
  checks: [
    {
      name: 'CK_equipamientofabrica_cantidad',
      expression: 'cantidadFisica > 0',
    },
  ],
  relations: {
    gabinete: {
      type: 'many-to-one',
      target: 'gabinete',
      joinColumn: { name: 'gabineteId' },
      onDelete: 'CASCADE',
      inverseSide: 'equipamientoFabrica',
    },
    tipoComponente: {
      type: 'many-to-one',
      target: 'TipoComponente',
      joinColumn: { name: 'tipoComponenteId' },
      onDelete: 'RESTRICT',
      inverseSide: 'equipamientosFabrica',
    },
    componentePC: {
      type: 'many-to-one',
      target: 'ComponentePC',
      joinColumn: { name: 'componentePCId' },
      nullable: true,
      onDelete: 'SET NULL',
      inverseSide: 'equipamientoFabrica',
    },
    posicionMontaje: {
      type: 'many-to-one',
      target: 'PosicionMontajeGabinete',
      joinColumn: { name: 'posicionMontajeId' },
      nullable: true,
      onDelete: 'SET NULL',
      inverseSide: 'equipamientoFabrica',
    },
  },
});

module.exports = [
  TipoComponente,
  PerfilTecnicoGabinete,
  GabineteFormatoMotherboard,
  GabineteFormatoFuente,
  PosicionMontajeGabinete,
  EquipamientoFabricaGabinete,
];
