
import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router";
import { Menu, Bell, LogOut, ChevronDown, Check } from "lucide-react";
import { ROUTES } from "../../constants/ROUTES";
import { useAuthStore } from "../../store/authStore";
import apiClient from "../../api/axios";
import SidePanel from "../Navbar/SidePanel";

const AdminTopNavbar = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const usuario = useAuthStore((state) => state.usuario);
  const logout = useAuthStore((state) => state.logout);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificaciones, setNotificaciones] = useState([]);
  const [noLeidas, setNoLeidas] = useState(0);
  const [cargandoNotificaciones, setCargandoNotificaciones] = useState(false);

  const profileRef = useRef(null);

  const closePanels = useCallback(() => {
    setNotificationsOpen(false);
    setProfileOpen(false);
  }, []);

  const cargarNotificaciones = useCallback(async () => {
    try {
      setCargandoNotificaciones(true);

      const [listaResponse, contadorResponse] = await Promise.all([
        apiClient.get("/notificaciones", {
          params: { pagina: 1, limite: 20 },
        }),
        apiClient.get("/notificaciones/no-leidas/contador"),
      ]);

      const resultado = listaResponse.data;

      setNotificaciones(
        Array.isArray(resultado) ? resultado : resultado.notificaciones || []
      );
      setNoLeidas(contadorResponse.data.noLeidas || 0);
    } catch (error) {
      console.error("Error al cargar notificaciones:", error);
    } finally {
      setCargandoNotificaciones(false);
    }
  }, []);

  useEffect(() => {
    cargarNotificaciones();
  }, [cargarNotificaciones]);

  const handleLogout = () => {
    logout();
    navigate(ROUTES.login, { replace: true });
  };

  const handleNotificationsClick = () => {
    const abrir = !notificationsOpen;
    setNotificationsOpen(abrir);
    setProfileOpen(false);

    if (abrir) cargarNotificaciones();
  };

  const handleProfileClick = (e) => {
    e.stopPropagation();
    setProfileOpen((prev) => !prev);
    setNotificationsOpen(false);
  };

  const marcarLeida = async (id) => {
    try {
      await apiClient.patch(`/notificaciones/${id}/leida`);
      await cargarNotificaciones();
    } catch (error) {
      console.error("Error al marcar notificación:", error);
    }
  };

  const marcarTodas = async () => {
    try {
      await apiClient.patch("/notificaciones/leidas");
      await cargarNotificaciones();
    } catch (error) {
      console.error("Error al marcar todas las notificaciones:", error);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-neutral-600 hover:bg-neutral-100"
            aria-label="Abrir menú"
          >
            <Menu size={24} />
          </button>

          <Link
            to={ROUTES.admin}
            className="text-lg font-bold tracking-tight text-neutral-900"
          >
            GraffiArt
          </Link>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleNotificationsClick}
            aria-label="Notificaciones"
            aria-expanded={notificationsOpen}
            className="relative p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900 transition-colors"
          >
            <Bell size={22} />

            {noLeidas > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white">
                {noLeidas > 99 ? "99+" : noLeidas}
              </span>
            )}
          </button>

          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={handleProfileClick}
              aria-label="Menú de usuario"
              aria-expanded={profileOpen}
              aria-haspopup="true"
              className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-neutral-100 transition-colors"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-white text-sm font-medium">
                {usuario?.nombre?.[0]?.toUpperCase() || "A"}
              </div>

              <span className="hidden sm:block text-sm font-medium text-neutral-700">
                {usuario?.nombre || "Admin"}
              </span>

              <ChevronDown className="h-4 w-4 text-neutral-500" aria-hidden="true" />
            </button>

            {profileOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 min-w-48 rounded-xl border border-neutral-200 bg-white py-1 shadow-lg"
              >
                <button
                  type="button"
                  onClick={handleLogout}
                  role="menuitem"
                  className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-neutral-100"
                >
                  <LogOut size={18} />
                  Cerrar sesión
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {notificationsOpen && (
        <SidePanel title="Notificaciones" onClose={closePanels}>
          <div className="space-y-4">
            {noLeidas > 0 && (
              <button
                type="button"
                onClick={marcarTodas}
                className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
              >
                <Check size={16} />
                Marcar todas como leídas
              </button>
            )}

            {cargandoNotificaciones ? (
              <p className="text-sm text-neutral-500">
                Cargando notificaciones...
              </p>
            ) : notificaciones.length === 0 ? (
              <p className="text-sm text-neutral-500">
                No hay notificaciones.
              </p>
            ) : (
              <div className="space-y-3">
                {notificaciones.map((notificacion) => (
                  <div
                    key={notificacion.id}
                    className={`rounded-lg border p-3 ${
                      notificacion.leida
                        ? "border-neutral-200 bg-white"
                        : "border-blue-200 bg-blue-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-neutral-900">
                        {notificacion.titulo}
                      </p>

                      {!notificacion.leida && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                      )}
                    </div>

                    <p className="mt-1 text-sm text-neutral-600">
                      {notificacion.resumen}
                    </p>

                    {!notificacion.leida && (
                      <button
                        type="button"
                        onClick={() => marcarLeida(notificacion.id)}
                        className="mt-2 text-xs font-medium text-blue-600 hover:text-blue-800"
                      >
                        Marcar como leída
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </SidePanel>
      )}
    </header>
  );
};

export default AdminTopNavbar;
