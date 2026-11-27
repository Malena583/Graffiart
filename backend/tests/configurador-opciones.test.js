const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { AppDataSource } = require('../src/lib/data-source');
const configuradorRoutes = require('../src/routes/configurador.routes');

test('GET /api/configurador/opciones es público y filtra opciones no disponibles', async () => {
  const activeDesign = {
    id: 'design-active',
    nombre: 'Diseño activo',
    descripcion: null,
    svg: '<svg>demo</svg>',
    activo: true,
    tamanos: [
      { codigo: 'MINI', activo: true },
      { codigo: 'INACTIVE_SIZE', activo: false },
    ],
  };
  const repositories = {
    disenogabinete: [
      activeDesign,
      {
        ...activeDesign,
        id: 'design-inactive',
        nombre: 'Diseño inactivo',
        activo: false,
      },
    ],
    tamanoconfigurador: [
      {
        codigo: 'MINI',
        nombre: 'Mini',
        precioBase: '100.00',
        altoMinCm: 20,
        altoMaxCm: 40,
        anchoMinCm: 20,
        anchoMaxCm: 40,
        profundidadMinCm: 20,
        profundidadMaxCm: 40,
        activo: true,
      },
      {
        codigo: 'INACTIVE_SIZE',
        nombre: 'Inactivo',
        precioBase: '0.00',
        altoMinCm: 1,
        altoMaxCm: 2,
        anchoMinCm: 1,
        anchoMaxCm: 2,
        profundidadMinCm: 1,
        profundidadMaxCm: 2,
        activo: false,
      },
    ],
    colorconfigurador: [
      { id: 'color-1', nombre: 'Rojo', codigoPantone: '185 C', activo: true },
      { id: 'color-2', nombre: 'Inactivo', codigoPantone: '186 C', activo: false },
      { id: 'color-3', nombre: 'Sin Pantone', codigoPantone: null, activo: true },
    ],
    PosicionMontajeDiseno: [
      {
        id: 'position-accessory',
        disenoId: 'design-active',
        nombre: 'Ventilación',
        slotSvgId: 'frontal-fan-1',
        categoriaAccesorioId: 'accessory-category-1',
        categoriaComponenteId: null,
        categoriaAccesorio: { id: 'accessory-category-1', nombre: 'Ventilación' },
        categoriaComponente: null,
        anchoMaxCm: '14.0',
        altoMaxCm: '14.0',
        profundidadMaxCm: null,
        cantidadMax: 2,
        activo: true,
      },
      {
        id: 'position-component',
        disenoId: 'design-active',
        nombre: 'Placa madre',
        slotSvgId: 'lateral-board-1',
        categoriaAccesorioId: null,
        categoriaComponenteId: 'component-category-1',
        categoriaAccesorio: null,
        categoriaComponente: { id: 'component-category-1', nombre: 'Placas madre' },
        anchoMaxCm: '30.5',
        altoMaxCm: '24.4',
        profundidadMaxCm: '3.0',
        cantidadMax: 1,
        activo: true,
      },
      {
        id: 'position-inactive',
        disenoId: 'design-active',
        nombre: 'Inactiva',
        slotSvgId: 'inactive-slot',
        categoriaAccesorioId: 'accessory-category-1',
        categoriaComponenteId: null,
        categoriaAccesorio: { id: 'accessory-category-1', nombre: 'Ventilación' },
        activo: false,
      },
      {
        id: 'position-inactive-design',
        disenoId: 'design-inactive',
        nombre: 'Diseño inactivo',
        slotSvgId: 'inactive-design-slot',
        categoriaAccesorioId: 'accessory-category-1',
        categoriaComponenteId: null,
        categoriaAccesorio: { id: 'accessory-category-1', nombre: 'Ventilación' },
        activo: true,
      },
    ],
    Accesorio: [
      {
        id: 'accessory-1',
        nombre: 'Ventilador',
        activo: true,
        stockActual: 3,
        precioVenta: '12500.00',
        costoUnitario: '8000.00',
        anchoCm: '12.0',
        altoCm: '12.0',
        profundidadCm: '2.5',
        categoria: { id: 'accessory-category-1', nombre: 'Ventilación' },
      },
      {
        id: 'accessory-empty',
        nombre: 'Sin stock',
        activo: true,
        stockActual: 0,
        precioVenta: '1.00',
        costoUnitario: '1.00',
        categoria: { id: 'accessory-category-1', nombre: 'Ventilación' },
      },
      {
        id: 'accessory-inactive',
        nombre: 'Inactivo',
        activo: false,
        stockActual: 5,
        precioVenta: '1.00',
        costoUnitario: '1.00',
        categoria: { id: 'accessory-category-1', nombre: 'Ventilación' },
      },
    ],
    ComponentePC: [
      {
        id: 'component-1',
        nombre: 'Placa ATX',
        activo: true,
        stockActual: 2,
        precioVenta: '95000.00',
        costoUnitario: '70000.00',
        anchoCm: '30.5',
        altoCm: '24.4',
        profundidadCm: '2.5',
        categoria: { id: 'component-category-1', nombre: 'Placas madre' },
      },
      {
        id: 'component-empty',
        nombre: 'Sin stock',
        activo: true,
        stockActual: 0,
        precioVenta: '1.00',
        costoUnitario: '1.00',
        categoria: { id: 'component-category-1', nombre: 'Placas madre' },
      },
      {
        id: 'component-inactive',
        nombre: 'Inactivo',
        activo: false,
        stockActual: 2,
        precioVenta: '1.00',
        costoUnitario: '1.00',
        categoria: { id: 'component-category-1', nombre: 'Placas madre' },
      },
    ],
  };

  const consultas = new Map();
  const getRepositoryOriginal = AppDataSource.getRepository;
  AppDataSource.getRepository = (nombre) => ({
    find: async (opciones) => {
      consultas.set(nombre, opciones);
      return repositories[nombre];
    },
  });

  const app = express();
  app.use('/api/configurador', configuradorRoutes);
  const server = app.listen(0, '127.0.0.1');

  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const response = await fetch(
      `http://127.0.0.1:${server.address().port}/api/configurador/opciones`,
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(body), [
      'disenos',
      'tamanos',
      'colores',
      'ubicaciones',
      'accesorios',
      'componentes',
    ]);
    assert.deepEqual(body.disenos.map(({ id }) => id), ['design-active']);
    assert.deepEqual(body.disenos[0].tamanoCodigos, ['MINI']);
    assert.deepEqual(body.tamanos.map(({ codigo }) => codigo), ['MINI']);
    assert.deepEqual(body.colores.map(({ id }) => id), ['color-1']);
    assert.deepEqual(
      body.ubicaciones.map(({ id }) => id),
      ['position-accessory', 'position-component'],
    );
    assert.equal(body.ubicaciones[0].tipo, 'accesorio');
    assert.equal(body.ubicaciones[0].anchoMaxCm, 14);
    assert.equal(body.ubicaciones[1].tipo, 'componente');
    assert.equal(body.accesorios.length, 1);
    assert.equal(body.accesorios[0].precioVenta, 12500);
    assert.equal(body.componentes.length, 1);
    assert.equal(body.componentes[0].profundidadCm, 2.5);
    assert.equal(JSON.stringify(body).includes('costoUnitario'), false);

    for (const entidad of [
      'disenogabinete',
      'tamanoconfigurador',
      'colorconfigurador',
    ]) {
      assert.equal(consultas.get(entidad).where.activo, true);
    }
    assert.equal(
      consultas.get('disenogabinete').select.tamanos.activo,
      true,
    );
    for (const entidad of ['Accesorio', 'ComponentePC']) {
      const { where } = consultas.get(entidad);
      assert.equal(where.activo, true);
      assert.equal(where.stockActual._type, 'moreThan');
      assert.equal(where.stockActual._value, 0);
    }
    assert.equal(consultas.get('PosicionMontajeDiseno').where.activo, true);
  } finally {
    AppDataSource.getRepository = getRepositoryOriginal;
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});
