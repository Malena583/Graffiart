const { In, MoreThan } = require('typeorm');
const { repo } = require('../lib/data-source');
const { esCodigoPantoneSolidCoated } = require('../lib/pantone');

const activo = (valor) => valor === true || valor === 1;
const numeroONull = (valor) => (valor == null ? null : Number(valor));

const CAMPOS_ARTICULO_PUBLICO = {
  id: true,
  nombre: true,
  activo: true,
  stockActual: true,
  categoria: { id: true, nombre: true },
  precioVenta: true,
  anchoCm: true,
  altoCm: true,
  profundidadCm: true,
};

function categoriaPublica(categoria) {
  if (!categoria) return null;
  return { id: categoria.id, nombre: categoria.nombre };
}

async function obtenerOpcionesConfigurador(req, res) {
  try {
    const [disenosDb, tamanosDb, coloresDb, accesoriosDb, componentesDb] =
      await Promise.all([
        repo('disenogabinete').find({
          where: { activo: true },
          relations: { tamanos: true },
          select: {
            id: true,
            nombre: true,
            descripcion: true,
            svg: true,
            activo: true,
            tamanos: { codigo: true, activo: true },
          },
          order: { nombre: 'ASC' },
        }),
        repo('tamanoconfigurador').find({
          where: { activo: true },
          select: {
            codigo: true,
            nombre: true,
            activo: true,
            precioBase: true,
            altoMinCm: true,
            altoMaxCm: true,
            anchoMinCm: true,
            anchoMaxCm: true,
            profundidadMinCm: true,
            profundidadMaxCm: true,
          },
          order: { precioBase: 'ASC', codigo: 'ASC' },
        }),
        repo('colorconfigurador').find({
          where: { activo: true },
          select: {
            id: true,
            nombre: true,
            codigoPantone: true,
            activo: true,
          },
          order: { nombre: 'ASC' },
        }),
        repo('Accesorio').find({
          where: { activo: true, stockActual: MoreThan(0) },
          relations: { categoria: true },
          select: CAMPOS_ARTICULO_PUBLICO,
          order: { nombre: 'ASC' },
        }),
        repo('ComponentePC').find({
          where: { activo: true, stockActual: MoreThan(0) },
          relations: { categoria: true },
          select: CAMPOS_ARTICULO_PUBLICO,
          order: { nombre: 'ASC' },
        }),
      ]);

    const tamanos = tamanosDb
      .filter((tamano) => activo(tamano.activo))
      .map((tamano) => ({
        codigo: tamano.codigo,
        nombre: tamano.nombre,
        precioBase: Number(tamano.precioBase),
        altoMinCm: Number(tamano.altoMinCm),
        altoMaxCm: Number(tamano.altoMaxCm),
        anchoMinCm: Number(tamano.anchoMinCm),
        anchoMaxCm: Number(tamano.anchoMaxCm),
        profundidadMinCm: Number(tamano.profundidadMinCm),
        profundidadMaxCm: Number(tamano.profundidadMaxCm),
      }));
    const codigosTamanosActivos = new Set(tamanos.map((tamano) => tamano.codigo));

    const disenos = disenosDb
      .filter((diseno) => activo(diseno.activo))
      .map((diseno) => ({
        id: diseno.id,
        nombre: diseno.nombre,
        descripcion: diseno.descripcion ?? '',
        svg: diseno.svg,
        tamanoCodigos: (diseno.tamanos || [])
          .filter(
            (tamano) =>
              activo(tamano.activo) &&
              codigosTamanosActivos.has(tamano.codigo),
          )
          .map((tamano) => tamano.codigo)
          .sort((a, b) => a.localeCompare(b)),
      }));
    const idsDisenosActivos = new Set(disenos.map((diseno) => diseno.id));

    const ubicacionesDb = idsDisenosActivos.size
      ? await repo('PosicionMontajeDiseno').find({
          where: {
            disenoId: In([...idsDisenosActivos]),
            activo: true,
          },
          relations: {
            categoriaAccesorio: true,
            categoriaComponente: true,
          },
          select: {
            id: true,
            disenoId: true,
            nombre: true,
            slotSvgId: true,
            categoriaAccesorioId: true,
            categoriaComponenteId: true,
            anchoMaxCm: true,
            altoMaxCm: true,
            profundidadMaxCm: true,
            cantidadMax: true,
            activo: true,
            categoriaAccesorio: { id: true, nombre: true },
            categoriaComponente: { id: true, nombre: true },
          },
          order: { disenoId: 'ASC', nombre: 'ASC' },
        })
      : [];

    const ubicaciones = ubicacionesDb
      .filter(
        (ubicacion) =>
          activo(ubicacion.activo) &&
          idsDisenosActivos.has(ubicacion.disenoId),
      )
      .map((ubicacion) => {
        const esAccesorio = ubicacion.categoriaAccesorioId != null;
        const categoria = esAccesorio
          ? ubicacion.categoriaAccesorio
          : ubicacion.categoriaComponente;
        return {
          disenoId: ubicacion.disenoId,
          id: ubicacion.id,
          nombre: ubicacion.nombre,
          slotSvgId: ubicacion.slotSvgId,
          tipo: esAccesorio ? 'accesorio' : 'componente',
          categoria: categoriaPublica(categoria),
          anchoMaxCm: numeroONull(ubicacion.anchoMaxCm),
          altoMaxCm: numeroONull(ubicacion.altoMaxCm),
          profundidadMaxCm: numeroONull(ubicacion.profundidadMaxCm),
          cantidadMax: ubicacion.cantidadMax,
        };
      })
      .filter((ubicacion) => ubicacion.categoria);

    const colores = coloresDb
      .filter(
        (color) =>
          activo(color.activo) &&
          esCodigoPantoneSolidCoated(color.codigoPantone),
      )
      .map(({ id, nombre, codigoPantone }) => ({ id, nombre, codigoPantone }));

    const mapearArticulos = (articulos) =>
      articulos
        .filter(
          (articulo) =>
            activo(articulo.activo) && Number(articulo.stockActual) > 0,
        )
        .map((articulo) => ({
          id: articulo.id,
          nombre: articulo.nombre,
          categoria: categoriaPublica(articulo.categoria),
          precioVenta: Number(articulo.precioVenta),
          anchoCm: numeroONull(articulo.anchoCm),
          altoCm: numeroONull(articulo.altoCm),
          profundidadCm: numeroONull(articulo.profundidadCm),
        }))
        .filter((articulo) => articulo.categoria);

    return res.json({
      disenos,
      tamanos,
      colores,
      ubicaciones,
      accesorios: mapearArticulos(accesoriosDb),
      componentes: mapearArticulos(componentesDb),
    });
  } catch (error) {
    console.error('Error al obtener las opciones del configurador:', error);
    return res.status(500).json({
      error: 'No se pudieron obtener las opciones del configurador.',
    });
  }
}

module.exports = { obtenerOpcionesConfigurador };
