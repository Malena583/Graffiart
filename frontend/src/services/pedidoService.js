import apiClient from "../api/axios";

export const crearPedido = async (pedido) => {
  const { data } = await apiClient.post("/pedidos", pedido);
  return data;
};

export const obtenerMisPedidos = async () => {
  const { data } = await apiClient.get("/pedidos/mis-pedidos");
  return data;
};

export const consultarSeguimiento = async (codigoPedido, codigoSeguimiento) => {
  const { data } = await apiClient.get("/pedidos/seguimiento", {
    params: { codigoPedido, codigoSeguimiento },
  });
  return data;
};


export const listarPedidos = async () => {
  const { data } = await apiClient.get("/pedidos");
  return data;
};

// Técnicos que se pueden asignar (rol TECNICO y cuenta activa).
export const listarTecnicosDisponibles = async () => {
  const { data } = await apiClient.get("/pedidos/tecnicos-disponibles");
  return data;
};

// Asigna o reasigna el técnico de un pedido (un pedido Pendiente pasa a En preparación).
export const asignarTecnicoPedido = async (id, tecnicoId) => {
  const { data } = await apiClient.patch(`/pedidos/${id}/tecnico`, {
    tecnicoId,
  });
  return data;
};

// Quita el técnico de un pedido EN_PREPARACION (el pedido vuelve a Pendiente).
export const desasignarTecnicoPedido = async (id) => {
  const { data } = await apiClient.delete(`/pedidos/${id}/tecnico`);
  return data;
};

