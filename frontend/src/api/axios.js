import axios from "axios";
import { API_URL } from "../constants/APP";
import { ROUTES } from "../constants/ROUTES";
import { useAuthStore } from "../store/authStore";

const apiClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Una respuesta 401 solo invalida la sesión si la petición fue enviada con el token
// que sigue guardado. Así, una respuesta tardía de una sesión anterior no cierra una
// sesión nueva, y varias respuestas 401 simultáneas cierran la sesión una sola vez.
const enviadaConTokenActual = (config) => {
  const { token } = useAuthStore.getState();
  return Boolean(token) && config?.headers?.Authorization === `Bearer ${token}`;
};

// Un 403 no pasa por acá a propósito: significa "sin permisos", no "sesión inválida".
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && enviadaConTokenActual(error.config)) {
      useAuthStore.getState().logout();
      // Si ya está en el login no se redirige, para no recargar la página ni entrar en bucle.
      if (window.location.pathname !== ROUTES.login) {
        window.location.assign(ROUTES.login);
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;
