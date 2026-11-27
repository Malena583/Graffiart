import apiClient from "../api/axios";

// Gestión de técnicos (solo administradores).
const BASE = "/usuarios/tecnicos";

export const listarTecnicos = async () => {
  const { data } = await apiClient.get(BASE);
  return data;
};

export const obtenerTecnico = async (id) => {
  const { data } = await apiClient.get(`${BASE}/${id}`);
  return data;
};

export const crearTecnico = async (payload) => {
  const { data } = await apiClient.post(BASE, payload);
  return data;
};

export const editarTecnico = async (id, payload) => {
  const { data } = await apiClient.put(`${BASE}/${id}`, payload);
  return data;
};

// Las cuentas de técnicos no se eliminan: se activan o desactivan.
export const cambiarEstadoTecnico = async (id, activo) => {
  const { data } = await apiClient.patch(`${BASE}/${id}/estado`, { activo });
  return data;
};

export default {
  listar: listarTecnicos,
  obtener: obtenerTecnico,
  crear: crearTecnico,
  editar: editarTecnico,
  cambiarEstado: cambiarEstadoTecnico,
};