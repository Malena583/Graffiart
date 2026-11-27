// frontend/src/constants/DASHBOARD.js
// Constantes y textos del Dashboard del panel de administración.

// Plazo provisional de entrega: días corridos desde la fecha de creación del
// pedido (createdAt). El sistema todavía no guarda una fecha estimada de
// entrega; cuando exista, solo hay que cambiar el cálculo en la página Admin.
// Para modificar el plazo, cambiar únicamente este valor.
export const DIAS_ENTREGA_ESTIMADA = 7;

export const MS_POR_DIA = 24 * 60 * 60 * 1000;

// Estados de un pedido (entidad pedido): PENDIENTE -> EN_PREPARACION ->
// ENVIADO -> ENTREGADO. Un pedido nuevo nace PENDIENTE (sin técnico).
// Pedidos "en proceso": los que todavía no fueron entregados.
export const ESTADOS_PEDIDO_EN_PROCESO = [
  "PENDIENTE",
  "EN_PREPARACION",
  "ENVIADO",
];

// Estado final: un pedido ENTREGADO nunca se considera atrasado.
export const ESTADOS_PEDIDO_FINALES = ["ENTREGADO"];

export const ESTADO_PEDIDO_LABELS = {
  PENDIENTE: "Pendiente",
  EN_PREPARACION: "En preparación",
  ENVIADO: "Enviado",
  ENTREGADO: "Entregado",
};

const pluralDias = (dias) => (dias === 1 ? "día" : "días");

export const DASHBOARD = {
  messages: {
    ordersLoadError: "No se pudieron cargar los pedidos.",
    productsLoadError: "No se pudieron cargar los productos.",
    materialsLoadError: "No se pudieron cargar los materiales y accesorios.",
  },
  sections: {
    inProcess: {
      title: "Productos en proceso",
      description:
        "Pedidos pendientes, en preparación o enviados que todavía no fueron entregados.",
      empty: "No hay pedidos en proceso.",
    },
    delayed: {
      title: "Productos con tardanza",
      description: (dias) =>
        `Pedidos que superaron el plazo estimado de ${dias} ${pluralDias(dias)} desde su creación y todavía no fueron entregados.`,
      empty: "No hay pedidos atrasados.",
    },
    lowStock: {
      title: "Stock bajo",
      description:
        "Productos, materiales y accesorios activos con stock igual o inferior al mínimo configurado.",
      empty: "No hay productos, materiales ni accesorios con stock bajo.",
    },
  },
  columns: {
    order: "Pedido",
    products: "Productos",
    status: "Estado",
    estimatedDate: "Fecha estimada",
    delay: "Atraso",
    actions: "Acciones",
    type: "Tipo",
    name: "Nombre",
    currentStock: "Stock actual",
    minStock: "Stock mínimo",
  },
  noDate: "Sin fecha",
  viewInOrders: "Ver en Pedidos",
  delayLessThanOneDay: "Menos de 1 día",
  delayDays: (dias) => `${dias} ${pluralDias(dias)}`,
  stockTypes: {
    product: "Producto",
    material: "Material",
    accessory: "Accesorio",
  },
};