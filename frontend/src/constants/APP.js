export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

export const LOCALE = "es-AR";
export const CURRENCY = "ARS";

export const ROLES = {
  admin: "ADMIN",
  cliente: "CLIENTE",
  tecnico: "TECNICO",
};

export const STORAGE_KEYS = {
  token: "graffiart_token",
  user: "graffiart_usuario",
};
