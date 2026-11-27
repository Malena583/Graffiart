import apiClient from "../api/axios";

export const listarCategoriasComponentes = async () => {
  const { data } = await apiClient.get("/categorias-componentes");
  return data;
};

export const crearCategoriaComponente = async (payload) => {
  const { data } = await apiClient.post("/categorias-componentes", payload);
  return data;
};

export const editarCategoriaComponente = async (id, payload) => {
  const { data } = await apiClient.put(
    `/categorias-componentes/${id}`,
    payload,
  );
  return data;
};

export const cambiarEstadoCategoriaComponente = async (id, activo) => {
  const { data } = await apiClient.patch(
    `/categorias-componentes/${id}/estado`,
    { activo },
  );
  return data;
};

export default {
  listar: listarCategoriasComponentes,
  crear: crearCategoriaComponente,
  editar: editarCategoriaComponente,
  cambiarEstado: cambiarEstadoCategoriaComponente,
};
