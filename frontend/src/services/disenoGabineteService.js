import apiClient from "../api/axios";

// Catálogo de diseños de gabinete (solo administradores).
// No confundir con disenoService.js, que maneja los diseños personales de cada cliente.
const BASE = "/disenos/catalogo";

export const listarDisenosGabinete = async () => {
  const { data } = await apiClient.get(BASE);
  return data;
};

// Devuelve el diseño con su SVG completo.
export const obtenerDisenoGabinete = async (id) => {
  const { data } = await apiClient.get(`${BASE}/${id}`);
  return data;
};

export const crearDisenoGabinete = async (payload) => {
  const { data } = await apiClient.post(BASE, payload);
  return data;
};

export const editarDisenoGabinete = async (id, payload) => {
  const { data } = await apiClient.put(`${BASE}/${id}`, payload);
  return data;
};

// Los diseños no se eliminan: se activan o desactivan.
export const cambiarEstadoDisenoGabinete = async (id, activo) => {
  const { data } = await apiClient.patch(`${BASE}/${id}/estado`, { activo });
  return data;
};

export default {
  listar: listarDisenosGabinete,
  obtener: obtenerDisenoGabinete,
  crear: crearDisenoGabinete,
  editar: editarDisenoGabinete,
  cambiarEstado: cambiarEstadoDisenoGabinete,
};