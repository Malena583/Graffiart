import { create } from "zustand";
import { STORAGE_KEYS } from "../constants/APP";

const readStoredUser = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.user) || "null");
  } catch {
    return null;
  }
};

// Sesión guardada: solo vale si hay token y usuario a la vez. El usuario guardado se usa
// para armar la interfaz; los permisos reales los decide siempre el backend.
const readStoredSession = () => {
  const token = localStorage.getItem(STORAGE_KEYS.token) || null;
  const usuario = token ? readStoredUser() : null;
  return usuario ? { usuario, token } : { usuario: null, token: null };
};

export const useAuthStore = create((set) => ({
  ...readStoredSession(),
  login: (usuario, token) => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    localStorage.setItem(STORAGE_KEYS.token, token);
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(usuario));
    set({ usuario, token });
  },
  logout: () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.user);
    set({ usuario: null, token: null });
  },
}));
