import apiClient from "../api/axios";

const basePath = (disenoId) =>
  `/disenos-gabinete/${encodeURIComponent(disenoId)}`;

export const listarPosicionesMontaje = async (
  disenoId,
  incluirInactivas = false,
) => {
  const query = incluirInactivas ? "?incluirInactivas=true" : "";
  const { data } = await apiClient.get(
    `${basePath(disenoId)}/ubicaciones${query}`,
  );
  return data;
};

export const listarSlotsSvg = async (disenoId) => {
  const { data } = await apiClient.get(`${basePath(disenoId)}/slots`);
  return data.slots;
};

export const crearPosicionMontaje = async (disenoId, payload) => {
  const { data } = await apiClient.post(
    `${basePath(disenoId)}/ubicaciones`,
    payload,
  );
  return data;
};

export const editarPosicionMontaje = async (disenoId, id, payload) => {
  const { data } = await apiClient.put(
    `${basePath(disenoId)}/ubicaciones/${encodeURIComponent(id)}`,
    payload,
  );
  return data;
};

export const desactivarPosicionMontaje = async (disenoId, id) => {
  const { data } = await apiClient.delete(
    `${basePath(disenoId)}/ubicaciones/${encodeURIComponent(id)}`,
  );
  return data;
};

export default {
  listar: listarPosicionesMontaje,
  listarSlotsSvg,
  crear: crearPosicionMontaje,
  editar: editarPosicionMontaje,
  desactivar: desactivarPosicionMontaje,
};
