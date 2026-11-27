import { createBrowserRouter, Navigate } from "react-router";
import { ROLES } from "./constants/APP";
import { ROUTES } from "./constants/ROUTES";
import Layout from "./components/Layout/Layout";
import AdminLayout from "./components/AdminLayout/AdminLayout";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute";
import TecnicoLayout from "./components/TecnicoLayout/TecnicoLayout";
import ConfiguratorWizard from "./pages/ConfiguratorWizard/ConfiguratorWizard";
import {Admin, AdminAccesorios, AdminComponentesPC, AdminCategorias, AdminColores, AdminDisenos, AdminMateriales, AdminPedidos, AdminPerfil, AdminProductos, AdminTamanos, AdminTecnicos, Carrito, Home, Inventario, Login, Perfil, ProductoDetalle, Productos, Register, SeguimientoPedido,
  TecnicoDashboard, TecnicoPedidos, TecnicoEnviados, TecnicoEntregados, TecnicoPedidoDetalle, TecnicoPerfil,
} from "./pages";

export const router = createBrowserRouter([
  // Panel admin: layout propio, SIN el Navbar/Footer públicos
  {
    element: <ProtectedRoute role={ROLES.admin} />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { path: ROUTES.admin, element: <Admin /> },
          { path: ROUTES.adminCategories, element: <AdminCategorias /> },
          { path: ROUTES.adminProducts, element: <AdminProductos /> },
          { path: ROUTES.inventory, element: <Inventario /> },
          { path: ROUTES.adminDesigns, element: <AdminDisenos /> },
          { path: ROUTES.adminSizes, element: <AdminTamanos /> },
          { path: ROUTES.adminColors, element: <AdminColores /> },
          { path: ROUTES.adminMaterials, element: <AdminMateriales /> },
          { path: ROUTES.adminAccessories, element: <AdminAccesorios /> },
          { path: ROUTES.adminComponentsPC, element: <AdminComponentesPC /> },
          { path: ROUTES.adminOrders, element: <AdminPedidos /> },
          { path: ROUTES.adminTechnicians, element: <AdminTecnicos /> },
          { path: ROUTES.adminProfile, element: <AdminPerfil /> },
        ],
      },
    ],
  },

  // Panel exclusivo del técnico.
  {
    element: <ProtectedRoute role={ROLES.tecnico} />,
    children: [
      {
        element: <TecnicoLayout />,
        children: [
          { path: ROUTES.technician, element: <TecnicoDashboard /> },
          { path: ROUTES.technicianOrders, element: <TecnicoPedidos /> },
          { path: ROUTES.technicianSent, element: <TecnicoEnviados /> },
          { path: ROUTES.technicianDelivered, element: <TecnicoEntregados /> },
          { path: ROUTES.technicianProfile, element: <TecnicoPerfil /> },
          {
            path: ROUTES.technicianOrderDetailPattern,
            element: <TecnicoPedidoDetalle />,
          },
        ],
      },
    ],
  },

  // Sitio público
  {
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: ROUTES.configurator, element: <ConfiguratorWizard /> },
      { path: ROUTES.products, element: <Productos /> },
      { path: ROUTES.productDetailPattern, element: <ProductoDetalle /> },
      { path: ROUTES.cart, element: <Carrito /> },
      { path: ROUTES.tracking, element: <SeguimientoPedido /> },

      { path: ROUTES.login, element: <Login /> },
      { path: ROUTES.register, element: <Register /> },
      { path: ROUTES.forgotPassword, element: <Login /> },
      { path: ROUTES.resetPassword, element: <Login /> },

      {
        element: <ProtectedRoute />,
        children: [{ path: ROUTES.profile, element: <Perfil /> }],
      },

      { path: "*", element: <Navigate to={ROUTES.home} replace /> },
    ],
  },
]);