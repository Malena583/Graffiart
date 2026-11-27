export const calcularPrecioConfigurador = ({
  tamanos = [],
  materiales = [],
  accesorios = [],
  cantidad = 1,
} = {}) =>
  [...tamanos, ...materiales, ...accesorios].reduce(
    (total, opcion) => total + Number(opcion.precio),
    0,
  ) * Number(cantidad);
