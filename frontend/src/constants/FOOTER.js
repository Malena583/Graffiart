import { ROUTES } from "./ROUTES";

export const FOOTER = {
  columns: [
    {
      title: "Tienda",
      links: [
        { label: "Todos los productos", to: ROUTES.products },
        { label: "Configurador", to: ROUTES.configurator },
      ],
    },
    {
      title: "Pedidos",
      links: [
        { label: "Seguir pedido", to: ROUTES.tracking },
        { label: "Carrito", to: ROUTES.cart },
      ],
    },
    {
      title: "Cuenta",
      links: [
        { label: "Mi perfil", to: ROUTES.profile },
        { label: "Ingresar", to: ROUTES.login },
      ],
    },
  ],
  description: "Accesorios para llevar tu setup al siguiente nivel.",
  social: {
    instagram: "Instagram",
    facebook: "Facebook",
    instagramUrl: "https://www.instagram.com/",
    facebookUrl: "https://www.facebook.com/",
  },
  copyright: "GraffiArt. Todos los derechos reservados.",
};