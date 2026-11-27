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

const PosicionMontajeDiseno = new EntitySchema({
  name: 'PosicionMontajeDiseno',
  tableName: 'posicionmontajediseno',
  columns: {
    id,
    disenoId: { type: 'varchar', length: 191 },
    slotSvgId: { type: 'varchar', length: 100 },
    nombre: { type: 'varchar', length: 100 },
    categoriaAccesorioId: { type: 'varchar', length: 191, nullable: true },
    categoriaComponenteId: { type: 'varchar', length: 191, nullable: true },
    anchoMaxCm: {
      type: 'decimal',
      precision: 6,
      scale: 1,
      nullable: true,
    },
    altoMaxCm: {
      type: 'decimal',
      precision: 6,
      scale: 1,
      nullable: true,
    },
    profundidadMaxCm: {
      type: 'decimal',
      precision: 6,
      scale: 1,
      nullable: true,
    },
    cantidadMax: { type: 'int', default: 1 },
    activo: { type: 'boolean', default: true },
    createdAt,
    updatedAt,
  },
  indices: [
    {
      name: 'UQ_posicionmontajediseno_diseno_slot',
      columns: ['disenoId', 'slotSvgId'],
      unique: true,
    },
    {
      name: 'IDX_posicionmontajediseno_categoriaAccesorioId',
      columns: ['categoriaAccesorioId'],
    },
    {
      name: 'IDX_posicionmontajediseno_categoriaComponenteId',
      columns: ['categoriaComponenteId'],
    },
  ],
  checks: [
    {
      name: 'CK_posicionmontajediseno_categoria',
      expression:
        '(categoriaAccesorioId IS NOT NULL AND categoriaComponenteId IS NULL) OR (categoriaAccesorioId IS NULL AND categoriaComponenteId IS NOT NULL)',
    },
    {
      name: 'CK_posicionmontajediseno_cantidad',
      expression: 'cantidadMax >= 1',
    },
  ],
  relations: {
    diseno: {
      type: 'many-to-one',
      target: 'disenogabinete',
      joinColumn: { name: 'disenoId' },
      onDelete: 'CASCADE',
    },
    categoriaAccesorio: {
      type: 'many-to-one',
      target: 'CategoriaAccesorio',
      joinColumn: { name: 'categoriaAccesorioId' },
      nullable: true,
      onDelete: 'RESTRICT',
      inverseSide: 'posicionesMontaje',
    },
    categoriaComponente: {
      type: 'many-to-one',
      target: 'CategoriaComponente',
      joinColumn: { name: 'categoriaComponenteId' },
      nullable: true,
      onDelete: 'RESTRICT',
      inverseSide: 'posicionesMontaje',
    },
  },
});

module.exports = [PosicionMontajeDiseno];
