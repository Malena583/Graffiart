const zlib = require('node:zlib');
const { validarSvgDiseno } = require('../src/lib/svgPlantilla');

const CATEGORIAS_PRODUCTO = [
  { nombre: 'Gamer', descripcion: 'Gabinetes para configuraciones gamer.' },
  { nombre: 'Oficina', descripcion: 'Gabinetes para equipos de oficina.' },
  { nombre: 'Compactos', descripcion: 'Gabinetes compactos para espacios reducidos.' },
];

const CATEGORIAS_ACCESORIO = [
  { nombre: 'Ventilación', descripcion: 'Ventiladores y refrigeración para gabinetes.' },
  { nombre: 'Iluminación', descripcion: 'Iluminación y controladores para gabinetes.' },
  { nombre: 'Montaje', descripcion: 'Soportes y elementos de montaje.' },
];

const CATEGORIAS_COMPONENTE = [
  { nombre: 'Procesadores', descripcion: 'Procesadores para PC.' },
  { nombre: 'Placas madre', descripcion: 'Placas madre para PC.' },
  { nombre: 'Memorias RAM', descripcion: 'Módulos de memoria RAM.' },
  { nombre: 'Fuentes', descripcion: 'Fuentes de alimentación para PC.' },
];

const MATERIALES = [
  {
    nombre: 'Demo - Tablero MDF 18 mm',
    codigo: 'DEMO-MDF-18',
    categoria: 'MDF',
    unidadMedida: 'M2',
    costoUnitario: 18500,
    stockMinimo: 2,
    descripcion: 'Insumo de demostración para paneles de gabinete.',
    stockInicial: 12,
  },
  {
    nombre: 'Demo - Melamina negra',
    codigo: 'DEMO-MEL-NEGRA',
    categoria: 'MELAMINA',
    unidadMedida: 'M2',
    costoUnitario: 22400,
    stockMinimo: 2,
    descripcion: 'Insumo de demostración con terminación negra.',
    stockInicial: 10,
  },
  {
    nombre: 'Demo - Perfil de aluminio',
    codigo: 'DEMO-ALU-PERFIL',
    categoria: 'METAL',
    unidadMedida: 'M',
    costoUnitario: 7800,
    stockMinimo: 3,
    descripcion: 'Perfil para estructuras y refuerzos.',
    stockInicial: 18,
  },
  {
    nombre: 'Demo - Panel de vidrio',
    codigo: 'DEMO-VIDRIO-PANEL',
    categoria: 'VIDRIO',
    unidadMedida: 'M2',
    costoUnitario: 31800,
    stockMinimo: 1,
    descripcion: 'Panel de vidrio para gabinete.',
    stockInicial: 8,
  },
  {
    nombre: 'Demo - Chapa de acero',
    codigo: 'DEMO-ACERO-CHAPA',
    categoria: 'ACERO',
    unidadMedida: 'KG',
    costoUnitario: 5600,
    stockMinimo: 4,
    descripcion: 'Chapa para piezas estructurales.',
    stockInicial: 25,
  },
  {
    nombre: 'Demo - Consumibles de acabado',
    codigo: 'DEMO-OTRO-ACABADO',
    categoria: 'OTRO',
    unidadMedida: 'BOLSA',
    costoUnitario: 4200,
    stockMinimo: 2,
    descripcion: 'Consumibles generales para fabricación.',
    stockInicial: 9,
  },
];

const ACCESORIOS = [
  {
    nombre: 'Demo - Ventilador ARGB 120 mm',
    descripcion: 'Ventilador ARGB para gabinete.',
    categoriaNombre: 'Ventilación',
    costoUnitario: 8500,
    precioVenta: 12900,
    anchoCm: 12,
    altoCm: 12,
    profundidadCm: 2.5,
    stockMinimo: 2,
    stockInicial: 12,
  },
  {
    nombre: 'Demo - Ventilador PWM 140 mm',
    descripcion: 'Ventilador PWM de 140 mm.',
    categoriaNombre: 'Ventilación',
    costoUnitario: 11200,
    precioVenta: 16900,
    anchoCm: 14,
    altoCm: 14,
    profundidadCm: 2.5,
    stockMinimo: 2,
    stockInicial: 10,
  },
  {
    nombre: 'Demo - Radiador compacto 240',
    descripcion: 'Radiador de refrigeración líquida de 240 mm.',
    categoriaNombre: 'Ventilación',
    costoUnitario: 36500,
    precioVenta: 48900,
    anchoCm: 12,
    altoCm: 27.7,
    profundidadCm: 2.7,
    stockMinimo: 1,
    stockInicial: 5,
  },
  {
    nombre: 'Demo - Radiador 360',
    descripcion: 'Radiador de refrigeración líquida de 360 mm.',
    categoriaNombre: 'Ventilación',
    costoUnitario: 49800,
    precioVenta: 65900,
    anchoCm: 12,
    altoCm: 39.7,
    profundidadCm: 2.7,
    stockMinimo: 1,
    stockInicial: 4,
  },
  {
    nombre: 'Demo - Tira LED ARGB 30 cm',
    descripcion: 'Tira LED direccionable para gabinete.',
    categoriaNombre: 'Iluminación',
    costoUnitario: 6200,
    precioVenta: 9900,
    anchoCm: 30,
    altoCm: 0.8,
    profundidadCm: 0.4,
    stockMinimo: 2,
    stockInicial: 14,
  },
  {
    nombre: 'Demo - Controlador ARGB',
    descripcion: 'Controlador para iluminación ARGB.',
    categoriaNombre: 'Iluminación',
    costoUnitario: 9200,
    precioVenta: 14500,
    anchoCm: 6,
    altoCm: 1.5,
    profundidadCm: 4,
    stockMinimo: 2,
    stockInicial: 8,
  },
  {
    nombre: 'Demo - Soporte vertical para GPU',
    descripcion: 'Soporte de montaje vertical para tarjeta gráfica.',
    categoriaNombre: 'Montaje',
    costoUnitario: 15400,
    precioVenta: 22900,
    anchoCm: 15,
    altoCm: 12,
    profundidadCm: 2.5,
    stockMinimo: 1,
    stockInicial: 6,
  },
  {
    nombre: 'Demo - Filtro antipolvo magnético',
    descripcion: 'Filtro magnético para entrada de aire.',
    categoriaNombre: 'Ventilación',
    costoUnitario: 3900,
    precioVenta: 6500,
    anchoCm: 14,
    altoCm: 14,
    profundidadCm: 0.2,
    stockMinimo: 3,
    stockInicial: 16,
  },
  {
    nombre: 'Demo - Hub PWM de 6 puertos',
    descripcion: 'Hub para ventiladores PWM.',
    categoriaNombre: 'Ventilación',
    costoUnitario: 7800,
    precioVenta: 11900,
    anchoCm: 6,
    altoCm: 1.2,
    profundidadCm: 3.5,
    stockMinimo: 2,
    stockInicial: 9,
  },
  {
    nombre: 'Demo - Kit de tornillos M3',
    descripcion: 'Kit de tornillos para montaje de componentes.',
    categoriaNombre: 'Montaje',
    costoUnitario: 2400,
    precioVenta: 4200,
    anchoCm: 8,
    altoCm: 1.5,
    profundidadCm: 5,
    stockMinimo: 3,
    stockInicial: 20,
  },
];

const COMPONENTES = [
  {
    nombre: 'Demo - Procesador Nova 6',
    marca: 'GraffiArt Demo',
    modelo: 'ND-600',
    categoriaNombre: 'Procesadores',
    descripcion: 'Procesador de demostración de seis núcleos.',
    especificaciones: { nucleos: 6, hilos: 12, socket: 'AM5' },
    anchoCm: 4,
    altoCm: 0.5,
    profundidadCm: 4,
    costoUnitario: 78000,
    precioVenta: 99900,
    stockMinimo: 2,
    stockInicial: 8,
  },
  {
    nombre: 'Demo - Procesador Nova 8',
    marca: 'GraffiArt Demo',
    modelo: 'ND-800',
    categoriaNombre: 'Procesadores',
    descripcion: 'Procesador de demostración de ocho núcleos.',
    especificaciones: { nucleos: 8, hilos: 16, socket: 'AM5' },
    anchoCm: 4,
    altoCm: 0.5,
    profundidadCm: 4,
    costoUnitario: 118000,
    precioVenta: 149900,
    stockMinimo: 2,
    stockInicial: 6,
  },
  {
    nombre: 'Demo - Procesador Core 12',
    marca: 'GraffiArt Demo',
    modelo: 'DC-1200',
    categoriaNombre: 'Procesadores',
    descripcion: 'Procesador de demostración de doce núcleos.',
    especificaciones: { nucleos: 12, hilos: 20, socket: 'LGA1700' },
    anchoCm: 4,
    altoCm: 0.5,
    profundidadCm: 4,
    costoUnitario: 156000,
    precioVenta: 194900,
    stockMinimo: 1,
    stockInicial: 4,
  },
  {
    nombre: 'Demo - Placa madre ATX Nova',
    marca: 'GraffiArt Demo',
    modelo: 'NM-B650',
    categoriaNombre: 'Placas madre',
    descripcion: 'Placa madre ATX de demostración.',
    especificaciones: { formato: 'ATX', socket: 'AM5', chipset: 'B650' },
    anchoCm: 30.5,
    altoCm: 24.4,
    profundidadCm: 2.5,
    costoUnitario: 87500,
    precioVenta: 112900,
    stockMinimo: 1,
    stockInicial: 5,
  },
  {
    nombre: 'Demo - Placa madre Micro Core',
    marca: 'GraffiArt Demo',
    modelo: 'MC-B760M',
    categoriaNombre: 'Placas madre',
    descripcion: 'Placa madre Micro ATX de demostración.',
    especificaciones: { formato: 'MICRO_ATX', socket: 'LGA1700', chipset: 'B760' },
    anchoCm: 24.4,
    altoCm: 24.4,
    profundidadCm: 2.5,
    costoUnitario: 72400,
    precioVenta: 94900,
    stockMinimo: 1,
    stockInicial: 6,
  },
  {
    nombre: 'Demo - Placa madre Mini Nova',
    marca: 'GraffiArt Demo',
    modelo: 'NN-A620I',
    categoriaNombre: 'Placas madre',
    descripcion: 'Placa madre Mini ITX de demostración.',
    especificaciones: { formato: 'ITX', socket: 'AM5', chipset: 'A620' },
    anchoCm: 17,
    altoCm: 17,
    profundidadCm: 2.5,
    costoUnitario: 96500,
    precioVenta: 124900,
    stockMinimo: 1,
    stockInicial: 3,
  },
  {
    nombre: 'Demo - Memoria RAM 16 GB',
    marca: 'GraffiArt Demo',
    modelo: 'DR-16-5600',
    categoriaNombre: 'Memorias RAM',
    descripcion: 'Módulo de memoria DDR5 de demostración.',
    especificaciones: { capacidadGB: 16, tipo: 'DDR5', velocidadMHz: 5600 },
    anchoCm: 13.3,
    altoCm: 3.2,
    profundidadCm: 0.8,
    costoUnitario: 24800,
    precioVenta: 32900,
    stockMinimo: 3,
    stockInicial: 12,
  },
  {
    nombre: 'Demo - Memoria RAM 32 GB',
    marca: 'GraffiArt Demo',
    modelo: 'DR-32-6000',
    categoriaNombre: 'Memorias RAM',
    descripcion: 'Kit de memoria DDR5 de demostración.',
    especificaciones: { capacidadGB: 32, tipo: 'DDR5', velocidadMHz: 6000 },
    anchoCm: 13.3,
    altoCm: 3.5,
    profundidadCm: 0.8,
    costoUnitario: 46800,
    precioVenta: 61900,
    stockMinimo: 2,
    stockInicial: 8,
  },
  {
    nombre: 'Demo - Fuente 650 W',
    marca: 'GraffiArt Demo',
    modelo: 'DF-650',
    categoriaNombre: 'Fuentes',
    descripcion: 'Fuente ATX de 650 W para demostración.',
    especificaciones: { potenciaW: 650, formato: 'ATX', certificacion: '80 PLUS Bronze' },
    anchoCm: 15,
    altoCm: 8.6,
    profundidadCm: 14,
    costoUnitario: 58400,
    precioVenta: 75900,
    stockMinimo: 2,
    stockInicial: 7,
  },
  {
    nombre: 'Demo - Fuente 850 W',
    marca: 'GraffiArt Demo',
    modelo: 'DF-850',
    categoriaNombre: 'Fuentes',
    descripcion: 'Fuente ATX de 850 W para demostración.',
    especificaciones: { potenciaW: 850, formato: 'ATX', certificacion: '80 PLUS Gold' },
    anchoCm: 15,
    altoCm: 8.6,
    profundidadCm: 16,
    costoUnitario: 89600,
    precioVenta: 116900,
    stockMinimo: 1,
    stockInicial: 4,
  },
];

const DISENOS = [
  {
    nombre: 'Demo - Nova Mesh',
    descripcion: 'Diseño compacto de demostración con frente mallado.',
    archivo: 'demo-nova-mesh.svg',
    tamano: 'mini',
    posiciones: [
      {
        slotSvgId: 'frontal-ventilacion-1',
        nombre: 'Ventilación frontal',
        tipo: 'accesorio',
        categoriaNombre: 'Ventilación',
        svgAccesorios: 'ventilacion',
        anchoMaxCm: 14,
        altoMaxCm: 14,
        profundidadMaxCm: 3,
        cantidadMax: 2,
        vista: 'frontal',
      },
      {
        slotSvgId: 'lateral-derecho-placa-1',
        nombre: 'Montaje de placa madre',
        tipo: 'componente',
        categoriaNombre: 'Placas madre',
        svgAccesorios: 'componentes',
        anchoMaxCm: 24.4,
        altoMaxCm: 24.4,
        profundidadMaxCm: 3,
        cantidadMax: 1,
        vista: 'lateral-derecho',
      },
    ],
  },
  {
    nombre: 'Demo - Flux Air',
    descripcion: 'Diseño de demostración de flujo de aire para formato medio.',
    archivo: 'demo-flux-air.svg',
    tamano: 'mid',
    posiciones: [
      {
        slotSvgId: 'frontal-ventilacion-2',
        nombre: 'Ventilación frontal',
        tipo: 'accesorio',
        categoriaNombre: 'Ventilación',
        svgAccesorios: 'ventilacion',
        anchoMaxCm: 14,
        altoMaxCm: 14,
        profundidadMaxCm: 3,
        cantidadMax: 3,
        vista: 'frontal',
      },
      {
        slotSvgId: 'lateral-derecho-placa-2',
        nombre: 'Montaje de placa madre',
        tipo: 'componente',
        categoriaNombre: 'Placas madre',
        svgAccesorios: 'componentes',
        anchoMaxCm: 30.5,
        altoMaxCm: 24.4,
        profundidadMaxCm: 3,
        cantidadMax: 1,
        vista: 'lateral-derecho',
      },
    ],
  },
  {
    nombre: 'Demo - Tower Core',
    descripcion: 'Diseño amplio de demostración para formato full tower.',
    archivo: 'demo-tower-core.svg',
    tamano: 'full',
    posiciones: [
      {
        slotSvgId: 'superior-ventilacion-3',
        nombre: 'Ventilación superior',
        tipo: 'accesorio',
        categoriaNombre: 'Ventilación',
        svgAccesorios: 'ventilacion',
        anchoMaxCm: 14,
        altoMaxCm: 14,
        profundidadMaxCm: 3,
        cantidadMax: 3,
        vista: 'superior',
      },
      {
        slotSvgId: 'lateral-derecho-placa-3',
        nombre: 'Montaje de placa madre',
        tipo: 'componente',
        categoriaNombre: 'Placas madre',
        svgAccesorios: 'componentes',
        anchoMaxCm: 30.5,
        altoMaxCm: 24.4,
        profundidadMaxCm: 3,
        cantidadMax: 1,
        vista: 'lateral-derecho',
      },
    ],
  },
];

const GABINETES = [
  {
    nombre: 'Demo Nova Mesh Mini',
    marca: 'GraffiArt Demo',
    costoUnitario: 89900,
    stockMinimo: 2,
    formato: 'ITX',
    materialChasis: 'ACERO',
    panel: 'MALLADO',
    tamano: 'MINI_TOWER',
    categoriaNombre: 'Compactos',
    stockInicial: 5,
  },
  {
    nombre: 'Demo Nova Glass Mini',
    marca: 'GraffiArt Demo',
    costoUnitario: 104900,
    stockMinimo: 2,
    formato: 'ITX',
    materialChasis: 'ALUMINIO',
    panel: 'VIDRIO_TEMPLADO',
    tamano: 'MINI_TOWER',
    categoriaNombre: 'Compactos',
    stockInicial: 4,
  },
  {
    nombre: 'Demo Cube Air Mini',
    marca: 'GraffiArt Demo',
    costoUnitario: 79900,
    stockMinimo: 2,
    formato: 'ITX',
    materialChasis: 'ACERO',
    panel: 'ACRILICO',
    tamano: 'MINI_TOWER',
    categoriaNombre: 'Compactos',
    stockInicial: 6,
  },
  {
    nombre: 'Demo Flux Air Micro',
    marca: 'GraffiArt Demo',
    costoUnitario: 114900,
    stockMinimo: 2,
    formato: 'MICRO_ATX',
    materialChasis: 'ACERO',
    panel: 'MALLADO',
    tamano: 'MID_TOWER',
    categoriaNombre: 'Gamer',
    stockInicial: 5,
  },
  {
    nombre: 'Demo Aurora Glass Mid',
    marca: 'GraffiArt Demo',
    costoUnitario: 139900,
    stockMinimo: 2,
    formato: 'ATX',
    materialChasis: 'ALUMINIO',
    panel: 'VIDRIO_TEMPLADO',
    tamano: 'MID_TOWER',
    categoriaNombre: 'Gamer',
    stockInicial: 4,
  },
  {
    nombre: 'Demo Studio Quiet Mid',
    marca: 'GraffiArt Demo',
    costoUnitario: 124900,
    stockMinimo: 2,
    formato: 'ATX',
    materialChasis: 'ACERO',
    panel: 'MALLADO',
    tamano: 'MID_TOWER',
    categoriaNombre: 'Oficina',
    stockInicial: 5,
  },
  {
    nombre: 'Demo Phantom RGB Mid',
    marca: 'GraffiArt Demo',
    costoUnitario: 154900,
    stockMinimo: 2,
    formato: 'ATX',
    materialChasis: 'ACERO',
    panel: 'ACRILICO',
    tamano: 'MID_TOWER',
    categoriaNombre: 'Gamer',
    stockInicial: 3,
  },
  {
    nombre: 'Demo Tower Core Full',
    marca: 'GraffiArt Demo',
    costoUnitario: 219900,
    stockMinimo: 1,
    formato: 'ATX',
    materialChasis: 'ALUMINIO',
    panel: 'VIDRIO_TEMPLADO',
    tamano: 'FULL_TOWER',
    categoriaNombre: 'Gamer',
    stockInicial: 2,
  },
  {
    nombre: 'Demo Titan XL Full',
    marca: 'GraffiArt Demo',
    costoUnitario: 249900,
    stockMinimo: 1,
    formato: 'ATX',
    materialChasis: 'ACERO',
    panel: 'MALLADO',
    tamano: 'FULL_TOWER',
    categoriaNombre: 'Gamer',
    stockInicial: 2,
  },
  {
    nombre: 'Demo Office Quiet Micro',
    marca: 'GraffiArt Demo',
    costoUnitario: 94900,
    stockMinimo: 2,
    formato: 'MICRO_ATX',
    materialChasis: 'ACERO',
    panel: 'ACRILICO',
    tamano: 'MINI_TOWER',
    categoriaNombre: 'Oficina',
    stockInicial: 6,
  },
];

const CODIGOS_TAMANO = {
  mini: ['MINI', 'MINI_TOWER'],
  mid: ['MID', 'MID_TOWER'],
  full: ['FULL_TOWER'],
};

const VISTAS = [
  'superior',
  'frontal',
  'lateral-derecho',
  'lateral-izquierdo',
];

const FONT_3X5 = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '111'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['110', '001', '010', '100', '111'],
  3: ['110', '001', '010', '001', '110'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '110', '001', '110'],
  6: ['011', '100', '110', '101', '010'],
  7: ['111', '001', '010', '010', '010'],
  8: ['010', '101', '010', '101', '010'],
  9: ['010', '101', '011', '001', '110'],
  '-': ['000', '000', '111', '000', '000'],
  ' ': ['000', '000', '000', '000', '000'],
};

const PLAN = [
  ['CategoriaProducto', CATEGORIAS_PRODUCTO.map(({ nombre }) => nombre)],
  ['CategoriaAccesorio', CATEGORIAS_ACCESORIO.map(({ nombre }) => nombre)],
  ['CategoriaComponente', CATEGORIAS_COMPONENTE.map(({ nombre }) => nombre)],
  ['Material', MATERIALES.map(({ codigo, nombre }) => `${codigo} - ${nombre}`)],
  ['Accesorio', ACCESORIOS.map(({ nombre }) => nombre)],
  ['ComponentePC', COMPONENTES.map(({ nombre }) => nombre)],
  ['DisenoGabinete', DISENOS.map(({ nombre }) => nombre)],
  [
    'PosicionMontajeDiseno',
    DISENOS.flatMap(({ nombre, posiciones }) =>
      posiciones.map((posicion) => `${nombre} / ${posicion.nombre} (${posicion.slotSvgId})`),
    ),
  ],
  ['Gabinete', GABINETES.map(({ nombre }) => nombre)],
];

function imprimirPlan() {
  console.log('Seed de demostración: se crearán solo los registros faltantes.');
  for (const [entidad, nombres] of PLAN) {
    console.log(`\n${entidad} (${nombres.length}):`);
    for (const nombre of nombres) console.log(`  - ${nombre}`);
  }
  const movimientos =
    MATERIALES.length +
    ACCESORIOS.length +
    COMPONENTES.length +
    GABINETES.length;
  console.log(`\nInventarioMovimiento (hasta ${movimientos} entradas de stock).`);
  console.log('\nConfirmación requerida: define SEED_CONFIRM=1 y repite el comando.');
  console.log('Sin esa variable, no se conecta a la base ni se realizan cambios.');
}

function crearSvgDiseno(diseno) {
  const zonas = VISTAS.map((vista, indice) => {
    const origenX = indice * 400;
    const idZona = `${vista}-zona-demo`;
    const slots = diseno.posiciones
      .filter((posicion) => posicion.vista === vista)
      .map(
        (posicion) =>
          `<rect data-slot="${posicion.slotSvgId}" data-accesorios="${posicion.svgAccesorios}" x="${origenX + 120}" y="160" width="100" height="80" fill="#2E2E30" stroke="#E575C2"/>`,
      )
      .join('');
    return `<g data-vista="${vista}" data-viewbox="${origenX} 0 400 400"><rect data-zona="${idZona}" data-permite="color" x="${origenX + 30}" y="30" width="340" height="340" fill="#2E2E30"/>${slots}</g>`;
  }).join('');

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 400" data-graffiart="1">${zonas}</svg>`;
  const validacion = validarSvgDiseno(svg);
  if (!validacion.valido) {
    throw new Error(
      `El SVG de "${diseno.nombre}" no cumple GraffiArt v1: ${validacion.errores.join(' ')}`,
    );
  }

  const slotsValidados = new Set(
    Object.values(validacion.vistas).flatMap((vista) =>
      vista.slots.map((slot) => slot.id),
    ),
  );
  for (const posicion of diseno.posiciones) {
    if (!slotsValidados.has(posicion.slotSvgId)) {
      throw new Error(
        `El slot "${posicion.slotSvgId}" no fue validado en "${diseno.nombre}".`,
      );
    }
  }
  return svg;
}

function escribirPixel(pixels, width, x, y, color) {
  const offset = (y * width + x) * 3;
  pixels[offset] = color[0];
  pixels[offset + 1] = color[1];
  pixels[offset + 2] = color[2];
}

function dibujarRectangulo(pixels, width, height, x, y, w, h, color) {
  const xInicio = Math.max(0, Math.floor(x));
  const yInicio = Math.max(0, Math.floor(y));
  const xFinal = Math.min(width, Math.ceil(x + w));
  const yFinal = Math.min(height, Math.ceil(y + h));
  for (let py = yInicio; py < yFinal; py += 1) {
    for (let px = xInicio; px < xFinal; px += 1) {
      escribirPixel(pixels, width, px, py, color);
    }
  }
}

function dibujarTexto(pixels, width, height, text, y, color) {
  const scale = 3;
  const advance = 4 * scale;
  const texto = text
    .toUpperCase()
    .replace(/[^A-Z0-9 -]/g, ' ')
    .slice(0, 24);
  const textoAncho = Math.max(0, texto.length * advance - scale);
  let x = Math.max(0, Math.floor((width - textoAncho) / 2));

  for (const caracter of texto) {
    const glifo = FONT_3X5[caracter] || FONT_3X5[' '];
    for (let fila = 0; fila < glifo.length; fila += 1) {
      for (let columna = 0; columna < glifo[fila].length; columna += 1) {
        if (glifo[fila][columna] === '1') {
          dibujarRectangulo(
            pixels,
            width,
            height,
            x + columna * scale,
            y + fila * scale,
            scale,
            scale,
            color,
          );
        }
      }
    }
    x += advance;
  }
}

function crearChunkPng(tipo, contenido) {
  const nombre = Buffer.from(tipo, 'ascii');
  const longitud = Buffer.alloc(4);
  longitud.writeUInt32BE(contenido.length, 0);
  const datosConTipo = Buffer.concat([nombre, contenido]);
  let crc = 0xffffffff;
  for (const byte of datosConTipo) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE((crc ^ 0xffffffff) >>> 0, 0);
  return Buffer.concat([longitud, datosConTipo, checksum]);
}

function crearPngDemo(nombre) {
  const width = 320;
  const height = 240;
  const fondo = [0x2e, 0x2e, 0x30];
  const rosa = [0xe5, 0x75, 0xc2];
  const pixels = Buffer.alloc(width * height * 3);

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      escribirPixel(pixels, width, x, y, fondo);
    }
  }

  dibujarRectangulo(pixels, width, height, 108, 24, 104, 158, rosa);
  dibujarRectangulo(pixels, width, height, 116, 32, 88, 142, fondo);
  dibujarRectangulo(pixels, width, height, 116, 32, 8, 142, rosa);
  dibujarRectangulo(pixels, width, height, 116, 32, 88, 8, rosa);
  dibujarRectangulo(pixels, width, height, 136, 50, 56, 88, rosa);
  dibujarRectangulo(pixels, width, height, 142, 56, 44, 76, fondo);
  dibujarRectangulo(pixels, width, height, 142, 148, 18, 8, rosa);
  dibujarRectangulo(pixels, width, height, 168, 148, 18, 8, rosa);
  dibujarTexto(pixels, width, height, nombre, 190, rosa);

  const rowBytes = width * 3;
  const scanlines = Buffer.alloc((rowBytes + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const inicio = y * (rowBytes + 1);
    scanlines[inicio] = 0;
    pixels.copy(scanlines, inicio + 1, y * rowBytes, (y + 1) * rowBytes);
  }

  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(width, 0);
  cabecera.writeUInt32BE(height, 4);
  cabecera[8] = 8;
  cabecera[9] = 2;
  cabecera[10] = 0;
  cabecera[11] = 0;
  cabecera[12] = 0;

  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    crearChunkPng('IHDR', cabecera),
    crearChunkPng('IDAT', zlib.deflateSync(scanlines)),
    crearChunkPng('IEND', Buffer.alloc(0)),
  ]);
  const dataUri = `data:image/png;base64,${png.toString('base64')}`;
  const match = /^data:image\/png;base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUri);
  if (!match) throw new Error(`No se pudo generar el PNG de "${nombre}".`);
  return Buffer.from(match[1], 'base64');
}

async function asegurarCategoria(manager, entidad, datos, conteos) {
  const repositorio = manager.getRepository(entidad);
  let categoria = await repositorio.findOneBy({ nombre: datos.nombre });
  if (!categoria) {
    categoria = await repositorio.save(
      repositorio.create({ ...datos, activo: true }),
    );
    conteos[entidad] += 1;
  }
  if (!categoria.activo) {
    throw new Error(`La categoría existente "${datos.nombre}" está inactiva.`);
  }
  return categoria;
}

async function asegurarPorNombre(manager, entidad, datos, conteos) {
  const repositorio = manager.getRepository(entidad);
  const existente = await repositorio.findOneBy({ nombre: datos.nombre });
  if (existente) return { registro: existente, creado: false };
  const registro = await repositorio.save(repositorio.create(datos));
  conteos[entidad] += 1;
  return { registro, creado: true };
}

async function asegurarMaterial(manager, datos, conteos) {
  const repositorio = manager.getRepository('material');
  const porNombre = await repositorio.findOneBy({ nombre: datos.nombre });
  const porCodigo = await repositorio.findOneBy({ codigo: datos.codigo });
  if (porNombre && porCodigo && porNombre.id !== porCodigo.id) {
    throw new Error(
      `El nombre y el código del material "${datos.nombre}" ya pertenecen a registros distintos.`,
    );
  }
  const existente = porCodigo || porNombre;
  if (existente) {
    if (
      existente.nombre !== datos.nombre ||
      existente.codigo !== datos.codigo
    ) {
      throw new Error(
        `Hay una colisión de nombre o código para el material "${datos.nombre}".`,
      );
    }
    return { registro: existente, creado: false };
  }

  const registro = await repositorio.save(
    repositorio.create({
      nombre: datos.nombre,
      codigo: datos.codigo,
      categoria: datos.categoria,
      unidadMedida: datos.unidadMedida,
      costoUnitario: datos.costoUnitario,
      stockMinimo: datos.stockMinimo,
      descripcion: datos.descripcion,
      activo: true,
      stockActual: 0,
    }),
  );
  conteos.Material += 1;
  return { registro, creado: true };
}

async function registrarEntradaStock(
  manager,
  { entidad, columnaId, articulo, cantidad },
  conteos,
) {
  const articuloRepo = manager.getRepository(entidad);
  const movimientoRepo = manager.getRepository('inventariomovimiento');
  const stockAnterior = Number(articulo.stockActual || 0);
  const stockNuevo = stockAnterior + cantidad;
  articulo.stockActual = stockNuevo;
  await articuloRepo.save(articulo);

  await movimientoRepo.save(
    movimientoRepo.create({
      tipo: 'ENTRADA',
      cantidad,
      motivo: 'Stock inicial',
      referencia: 'Seed de demostración',
      usuarioId: null,
      materialId: null,
      gabineteId: null,
      accesorioId: null,
      componentePCId: null,
      [columnaId]: articulo.id,
    }),
  );
  conteos.InventarioMovimiento += 1;
}

async function asegurarArticuloConStock(
  manager,
  { entidad, columnaId, datos, cantidad },
  conteos,
) {
  const resultado = await asegurarPorNombre(
    manager,
    entidad,
    { ...datos, activo: true, stockActual: 0 },
    conteos,
  );
  if (resultado.creado) {
    await registrarEntradaStock(
      manager,
      {
        entidad,
        columnaId,
        articulo: resultado.registro,
        cantidad,
      },
      conteos,
    );
  }
  return resultado.registro;
}

async function buscarTamanoActivo(manager, clave) {
  const repositorio = manager.getRepository('tamanoconfigurador');
  for (const codigo of CODIGOS_TAMANO[clave]) {
    const tamano = await repositorio.findOneBy({ codigo });
    if (tamano?.activo) return tamano;
  }
  throw new Error(
    `No se encontró un tamaño activo para "${clave}". Se buscaron: ${CODIGOS_TAMANO[clave].join(', ')}.`,
  );
}

async function asegurarDiseno(manager, datos, tamano, svg, conteos) {
  const repositorio = manager.getRepository('disenogabinete');
  const existente = await repositorio.findOne({
    where: { nombre: datos.nombre },
    relations: { tamanos: true },
  });
  if (existente) {
    const tieneTamano = existente.tamanos.some(
      (asignado) => asignado.codigo === tamano.codigo,
    );
    if (!existente.activo || existente.svg !== svg || !tieneTamano) {
      throw new Error(
        `El diseño existente "${datos.nombre}" difiere del demo esperado; no se modificó.`,
      );
    }
    return { registro: existente, creado: false };
  }

  const registro = await repositorio.save(
    repositorio.create({
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      svg,
      svgNombreArchivo: datos.archivo,
      activo: true,
      tamanos: [tamano],
    }),
  );
  conteos.DisenoGabinete += 1;
  return { registro, creado: true };
}

async function asegurarPosicion(
  manager,
  { diseno, datos, categoriaAccesorio, categoriaComponente },
  conteos,
) {
  const repositorio = manager.getRepository('PosicionMontajeDiseno');
  const existente = await repositorio.findOneBy({
    disenoId: diseno.id,
    slotSvgId: datos.slotSvgId,
  });
  const categoriaAccesorioId = categoriaAccesorio?.id || null;
  const categoriaComponenteId = categoriaComponente?.id || null;
  if (existente) {
    if (
      !existente.activo ||
      existente.nombre !== datos.nombre ||
      existente.categoriaAccesorioId !== categoriaAccesorioId ||
      existente.categoriaComponenteId !== categoriaComponenteId
    ) {
      throw new Error(
        `La posición "${datos.slotSvgId}" del diseño "${diseno.nombre}" difiere del demo esperado; no se modificó.`,
      );
    }
    return;
  }

  await repositorio.save(
    repositorio.create({
      disenoId: diseno.id,
      slotSvgId: datos.slotSvgId,
      nombre: datos.nombre,
      categoriaAccesorioId,
      categoriaComponenteId,
      anchoMaxCm: datos.anchoMaxCm,
      altoMaxCm: datos.altoMaxCm,
      profundidadMaxCm: datos.profundidadMaxCm,
      cantidadMax: datos.cantidadMax,
      activo: true,
    }),
  );
  conteos.PosicionMontajeDiseno += 1;
}

async function buscarCategorias(manager, entidad, datos, conteos) {
  const resultado = new Map();
  for (const categoria of datos) {
    resultado.set(
      categoria.nombre,
      await asegurarCategoria(manager, entidad, categoria, conteos),
    );
  }
  return resultado;
}

function crearConteos() {
  return {
    CategoriaProducto: 0,
    CategoriaAccesorio: 0,
    CategoriaComponente: 0,
    Material: 0,
    Accesorio: 0,
    ComponentePC: 0,
    DisenoGabinete: 0,
    PosicionMontajeDiseno: 0,
    Gabinete: 0,
    InventarioMovimiento: 0,
  };
}

async function ejecutarSeed(manager) {
  const conteos = crearConteos();
  const categoriasProducto = await buscarCategorias(
    manager,
    'CategoriaProducto',
    CATEGORIAS_PRODUCTO,
    conteos,
  );
  const categoriasAccesorio = await buscarCategorias(
    manager,
    'CategoriaAccesorio',
    CATEGORIAS_ACCESORIO,
    conteos,
  );
  const categoriasComponente = await buscarCategorias(
    manager,
    'CategoriaComponente',
    CATEGORIAS_COMPONENTE,
    conteos,
  );

  for (const material of MATERIALES) {
    const resultado = await asegurarMaterial(manager, material, conteos);
    if (resultado.creado) {
      await registrarEntradaStock(
        manager,
        {
          entidad: 'material',
          columnaId: 'materialId',
          articulo: resultado.registro,
          cantidad: material.stockInicial,
        },
        conteos,
      );
    }
  }

  for (const accesorio of ACCESORIOS) {
    const categoria = categoriasAccesorio.get(accesorio.categoriaNombre);
    await asegurarArticuloConStock(
      manager,
      {
        entidad: 'Accesorio',
        columnaId: 'accesorioId',
        datos: {
          nombre: accesorio.nombre,
          descripcion: accesorio.descripcion,
          categoriaId: categoria.id,
          costoUnitario: accesorio.costoUnitario,
          precioVenta: accesorio.precioVenta,
          anchoCm: accesorio.anchoCm,
          altoCm: accesorio.altoCm,
          profundidadCm: accesorio.profundidadCm,
          stockMinimo: accesorio.stockMinimo,
        },
        cantidad: accesorio.stockInicial,
      },
      conteos,
    );
  }

  for (const componente of COMPONENTES) {
    const categoria = categoriasComponente.get(componente.categoriaNombre);
    await asegurarArticuloConStock(
      manager,
      {
        entidad: 'ComponentePC',
        columnaId: 'componentePCId',
        datos: {
          nombre: componente.nombre,
          descripcion: componente.descripcion,
          categoriaId: categoria.id,
          costoUnitario: componente.costoUnitario,
          precioVenta: componente.precioVenta,
          marca: componente.marca,
          modelo: componente.modelo,
          especificaciones: componente.especificaciones,
          anchoCm: componente.anchoCm,
          altoCm: componente.altoCm,
          profundidadCm: componente.profundidadCm,
          stockMinimo: componente.stockMinimo,
        },
        cantidad: componente.stockInicial,
      },
      conteos,
    );
  }

  const tamanos = {
    mini: await buscarTamanoActivo(manager, 'mini'),
    mid: await buscarTamanoActivo(manager, 'mid'),
    full: await buscarTamanoActivo(manager, 'full'),
  };
  const disenosGuardados = [];
  for (const diseno of DISENOS) {
    const svg = crearSvgDiseno(diseno);
    const resultado = await asegurarDiseno(
      manager,
      diseno,
      tamanos[diseno.tamano],
      svg,
      conteos,
    );
    disenosGuardados.push({ diseno: resultado.registro, datos: diseno });
  }

  for (const { diseno, datos } of disenosGuardados) {
    for (const posicion of datos.posiciones) {
      const categoriaAccesorio =
        posicion.tipo === 'accesorio'
          ? categoriasAccesorio.get(posicion.categoriaNombre)
          : null;
      const categoriaComponente =
        posicion.tipo === 'componente'
          ? categoriasComponente.get(posicion.categoriaNombre)
          : null;
      await asegurarPosicion(
        manager,
        {
          diseno,
          datos: posicion,
          categoriaAccesorio,
          categoriaComponente,
        },
        conteos,
      );
    }
  }

  for (const gabinete of GABINETES) {
    const categoria = categoriasProducto.get(gabinete.categoriaNombre);
    await asegurarArticuloConStock(
      manager,
      {
        entidad: 'gabinete',
        columnaId: 'gabineteId',
        datos: {
          nombre: gabinete.nombre,
          marca: gabinete.marca,
          costoUnitario: gabinete.costoUnitario,
          stockMinimo: gabinete.stockMinimo,
          formato: gabinete.formato,
          materialChasis: gabinete.materialChasis,
          panel: gabinete.panel,
          tamano: gabinete.tamano,
          categoriaId: categoria.id,
          imagen: crearPngDemo(gabinete.nombre),
        },
        cantidad: gabinete.stockInicial,
      },
      conteos,
    );
  }

  return conteos;
}

async function main() {
  imprimirPlan();
  if (process.env.SEED_CONFIRM !== '1') {
    console.log('\nNo se hicieron cambios.');
    return;
  }

  const { AppDataSource, initDataSource } = require('../src/lib/data-source');
  await initDataSource();
  try {
    const conteos = await AppDataSource.transaction(ejecutarSeed);
    console.log('\nSeed demo completado. Registros creados:');
    for (const [entidad, cantidad] of Object.entries(conteos)) {
      console.log(`  ${entidad}: ${cantidad}`);
    }
  } finally {
    if (AppDataSource.isInitialized) await AppDataSource.destroy();
  }
}

main().catch((error) => {
  console.error('No se pudo completar el seed demo:', error);
  process.exitCode = 1;
});
