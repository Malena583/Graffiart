// Reglas y mensajes compartidos para validar cantidades e identificadores
// que intervienen en la compra (carrito y pedidos).

const CANTIDAD_MINIMA = 1;
const CANTIDAD_MAXIMA = 100;
const LONGITUD_MAXIMA_ID = 191;

const MENSAJES_STOCK = {
  cantidadInvalida: 'Hay una cantidad de artículos no válida.',
  cantidadCarritoInvalida: `La cantidad debe ser un entero entre ${CANTIDAD_MINIMA} y ${CANTIDAD_MAXIMA}.`,
  cantidadCarritoExcedida: `La cantidad total de un artículo en el carrito no puede superar ${CANTIDAD_MAXIMA}.`,
  gabineteIdInvalido: 'Falta el identificador de un gabinete.',
  tamanoInvalido: 'La configuración no tiene un tamaño.',
  idsInvalidos: 'La configuración contiene identificadores no válidos.',
  materialRequerido: 'La configuración debe incluir al menos un material.',
};

// Devuelve la cantidad como entero dentro del rango permitido o null.
// Se aceptan números enteros y textos formados solo por dígitos ("3");
// se rechazan decimales, arreglos, booleanos, nulos y valores fuera de rango.
function normalizarCantidad(valor) {
  let numero = null;

  if (typeof valor === 'number') {
    numero = valor;
  } else if (typeof valor === 'string' && /^\d+$/.test(valor.trim())) {
    numero = Number(valor.trim());
  }

  return Number.isInteger(numero) &&
    numero >= CANTIDAD_MINIMA &&
    numero <= CANTIDAD_MAXIMA
    ? numero
    : null;
}

// Un identificador válido es un texto no vacío con la longitud de la columna.
const esIdValido = (valor) =>
  typeof valor === 'string' &&
  valor.trim() !== '' &&
  valor.length <= LONGITUD_MAXIMA_ID;

// Una lista opcional: undefined es válido (se trata como vacía);
// si viene, debe ser un arreglo de identificadores válidos.
const sonIdsValidos = (lista) =>
  lista === undefined || (Array.isArray(lista) && lista.every(esIdValido));

module.exports = {
  CANTIDAD_MINIMA,
  CANTIDAD_MAXIMA,
  MENSAJES_STOCK,
  normalizarCantidad,
  esIdValido,
  sonIdsValidos,
};