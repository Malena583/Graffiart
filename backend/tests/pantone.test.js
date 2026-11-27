const test = require('node:test');
const assert = require('node:assert/strict');
const {
  normalizarCodigoPantone,
  esCodigoPantoneSolidCoated,
} = require('../src/lib/pantone');

test('normalizes Pantone Solid Coated code casing and spacing', () => {
  assert.equal(normalizarCodigoPantone(' 185   c '), '185 C');
});

test('accepts Solid Coated C code format', () => {
  assert.equal(esCodigoPantoneSolidCoated('185 C'), true);
});

test('rejects HEX values and codes from other guide suffixes', () => {
  assert.equal(esCodigoPantoneSolidCoated('#FF0000'), false);
  assert.equal(esCodigoPantoneSolidCoated('185 U'), false);
  assert.equal(esCodigoPantoneSolidCoated('185 TCX'), false);
});
