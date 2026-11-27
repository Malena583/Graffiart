import apiClient from "../api/axios";

export const listarCategoriasAccesorios = async () => {
  const { data } = await apiClient.get("/categorias-accesorios");
  return data;
};

export const crearCategoriaAccesorio = async (payload) => {
  const { data } = await apiClient.post("/categorias-accesorios", payload);
  return data;
};

export const editarCategoriaAccesorio = async (id, payload) => {
  const { data } = await apiClient.put(
    `/categorias-accesorios/${id}`,
    payload,
  );
  return data;
};

export const cambiarEstadoCategoriaAccesorio = async (id, activo) => {
  const { data } = await apiClient.patch(
    `/categorias-accesorios/${id}/estado`,
    { activo },
  );
  return data;
};

export default {
  listar: listarCategoriasAccesorios,
  crear: crearCategoriaAccesorio,
  editar: editarCategoriaAccesorio,
  cambiarEstado: cambiarEstadoCategoriaAccesorio,
};
