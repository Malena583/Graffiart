const CODIGO_PANTONE_SOLID_COATED = /^\d{1,5} C$/;

const normalizarCodigoPantone = (value) =>
  typeof value === 'string'
    ? value.trim().toUpperCase().replace(/\s+/g, ' ')
    : '';

const esCodigoPantoneSolidCoated = (value) =>
  CODIGO_PANTONE_SOLID_COATED.test(normalizarCodigoPantone(value));

module.exports = {
  normalizarCodigoPantone,
  esCodigoPantoneSolidCoated,
};
