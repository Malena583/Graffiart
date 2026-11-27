const { registrarNotificacion } = require('./notificacion.service');

const TIPOS_RECURSO = {
  material: 'MATERIAL',
  gabinete: 'GABINETE',
  accesorio: 'ACCESORIO',
  componentePC: 'COMPONENTE_PC',
};

async function registrarEventosInventario({
  manager,
  entidad,
  articulo,
  stockAnterior,
  stockNuevo,
  movimiento,
}) {
  if (
    !manager ||
    !Object.prototype.hasOwnProperty.call(TIPOS_RECURSO, entidad) ||
    !articulo?.id ||
    !movimiento?.id
  ) {
    throw new TypeError('Faltan datos para registrar el evento de inventario.');
  }

  const anterior = Number(stockAnterior);
  const actual = Number(stockNuevo);
  const minimo = Number(articulo.stockMinimo || 0);
  const tipoRecurso = TIPOS_RECURSO[entidad];
  const nombre = articulo.nombre || articulo.codigo || 'Artículo';
  const recurso = {
    recursoTipo: tipoRecurso,
    recursoId: articulo.id,
  };

  const registrar = (tipoEvento, titulo, resumen) =>
    registrarNotificacion({
      tipoEvento,
      titulo,
      resumen,
      ...recurso,
      claveEvento: `INVENTARIO:${movimiento.id}:${tipoEvento}`,
    }, manager);

  if (
    Number.isFinite(anterior) &&
    Number.isFinite(actual) &&
    anterior > minimo &&
    actual > 0 &&
    actual <= minimo
  ) {
    await registrar(
      'STOCK_BAJO',
      `Stock bajo: ${nombre}`,
      `${nombre}: stock actual ${actual}; stock mínimo ${minimo}.`,
    );
  }

  if (
    Number.isFinite(anterior) &&
    Number.isFinite(actual) &&
    anterior > 0 &&
    actual === 0
  ) {
    await registrar(
      'STOCK_AGOTADO',
      `Stock agotado: ${nombre}`,
      `${nombre}: stock actual 0; stock mínimo ${minimo}.`,
    );
  }

  if (
    movimiento.tipo === 'ENTRADA' &&
    Number.isFinite(anterior) &&
    Number.isFinite(actual) &&
    actual > anterior
  ) {
    await registrar(
      'NUEVO_INGRESO',
      `Nuevo ingreso: ${nombre}`,
      `Ingreso de ${actual - anterior} para ${nombre}; stock actual ${actual}; stock mínimo ${minimo}.`,
    );
  }
}

module.exports = { registrarEventosInventario };
