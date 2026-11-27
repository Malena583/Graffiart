export const SEGUIMIENTO = {
  title: "Seguir pedido",
  subtitle:
    "Ingresá el número de pedido y el código secreto que recibiste al comprar.",
  fields: {
    codigoPedido: {
      name: "codigoPedido",
      label: "Código de pedido",
      placeholder: "Ej.: GA-123456",
    },
    codigoSeguimiento: {
      name: "codigoSeguimiento",
      label: "Código secreto de seguimiento",
      placeholder: "Pegá el código que recibiste al finalizar la compra",
    },
  },
  submit: "Consultar pedido",
  loading: "Consultando...",
  required: "Completá el código de pedido y el código secreto de seguimiento.",
  notFound:
    "No encontramos un pedido con esos datos. Verificá el número de pedido y el código secreto.",
  loadError: "No se pudo consultar el pedido. Intentá nuevamente más tarde.",
  orderTitle: "Detalle del pedido",
  status: "Estado actual",
  orderCode: "Código del pedido",
  orderDate: "Fecha del pedido",
  total: "Total",
  items: "Productos",
  itemQuantity: (quantity) => `Cantidad: ${quantity}`,
  itemUnitPrice: (price) => `${price} por unidad`,
  emptyItems: "El pedido no contiene productos para mostrar.",
  invalidDate: "No disponible",
  unknownStatus: "Estado no disponible",
  orderStates: {
    PENDIENTE: "Pendiente",
    EN_PREPARACION: "En preparación",
    ENVIADO: "Enviado",
    ENTREGADO: "Entregado",
  },
};
