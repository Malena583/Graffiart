import { ROUTES } from "./ROUTES";

export const NAVBAR = {
  links: [
    { label: "Inicio", to: ROUTES.home },
    { label: "Configurador", to: ROUTES.configurator },
    { label: "Catálogo", to: ROUTES.products },
    { label: "Seguir pedido", to: ROUTES.tracking },
  ],
  // Botón que solo ve un ADMIN autenticado mientras recorre el sitio público
  backToAdmin: { label: "Volver a administración", to: ROUTES.admin },
  aria: {
    profile: "Mi perfil",
    logout: "Cerrar sesión",
    login: "Ingresar",
    register: "Registrarme",
    cart: "Carrito",
    search: "Buscar productos",
    closeSearch: "Cerrar búsqueda",
    openMenu: "Abrir menú",
    closeMenu: "Cerrar menú",
  },
};
