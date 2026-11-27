import { ROLES } from "../constants/APP";
import { ROUTES } from "../constants/ROUTES";

// Destino después de iniciar sesión (o si ya hay sesión iniciada).
export const getPostLoginRoute = (usuario) => {
  if (usuario?.rol === ROLES.admin) return ROUTES.admin;
  if (usuario?.rol === ROLES.tecnico) return ROUTES.technician;
  return ROUTES.home;
};