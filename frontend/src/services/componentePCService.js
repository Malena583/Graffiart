import apiClient from "../api/axios";

export const listarComponentesPC = async () => {
  const { data } = await apiClient.get("/componentes-pc");
  return data;
};

export const crearComponentePC = async (payload) => {
  const { data } = await apiClient.post("/componentes-pc", payload);
  return data;
};

export const editarComponentePC = async (id, payload) => {
  const camposEditables = { ...payload };
  delete camposEditables.stockActual;
  const { data } = await apiClient.put(
    `/componentes-pc/${id}`,
    camposEditables,
  );
  return data;
};

export const cambiarEstadoComponentePC = async (id, activo) => {
  const { data } = await apiClient.patch(`/componentes-pc/${id}/estado`, {
    activo,
  });
  return data;
};

export default {
  listar: listarComponentesPC,
  crear: crearComponentePC,
  editar: editarComponentePC,
  cambiarEstado: cambiarEstadoComponentePC,
};
