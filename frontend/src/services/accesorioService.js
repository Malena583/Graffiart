import apiClient from "../api/axios";

export const listarAccesorios = async () => {
  const { data } = await apiClient.get("/accesorios");
  return data;
};

export const crearAccesorio = async (payload) => {
  const { data } = await apiClient.post("/accesorios", payload);
  return data;
};

export const editarAccesorio = async (id, payload) => {
  const camposEditables = { ...payload };
  delete camposEditables.stockActual;
  const { data } = await apiClient.put(`/accesorios/${id}`, camposEditables);
  return data;
};

export const cambiarEstadoAccesorio = async (id, activo) => {
  const { data } = await apiClient.patch(`/accesorios/${id}/estado`, {
    activo,
  });
  return data;
};

export default {
  listar: listarAccesorios,
  crear: crearAccesorio,
  editar: editarAccesorio,
  cambiarEstado: cambiarEstadoAccesorio,
};
