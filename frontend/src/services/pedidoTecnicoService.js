import apiClient from "../api/axios";

export const listarMisPedidosTecnico = async (estado) => {
  const { data } = await apiClient.get("/pedidos/tecnico/mis-pedidos", {
    params: estado ? { estado } : undefined,
  });
  return data;
};

export const obtenerPedidoTecnico = async (id) => {
  const { data } = await apiClient.get(`/pedidos/tecnico/${id}`);
  return data;
};

export const marcarPedidoEnviado = async (id) => {
  const { data } = await apiClient.patch(`/pedidos/tecnico/${id}/enviado`);
  return data;
};

export const marcarPedidoEntregado = async (id) => {
  const { data } = await apiClient.patch(`/pedidos/tecnico/${id}/entregado`);
  return data;
};
