import apiClient from "../api/axios";

export const listarOpcionesConfigurador = async () => {
  const { data } = await apiClient.get("/configurador/opciones");
  return data;
};
