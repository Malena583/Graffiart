import { LogOut, Menu } from "lucide-react";
import { useNavigate } from "react-router";
import { ROUTES } from "../../constants/ROUTES";
import { useAuthStore } from "../../store/authStore";

const TecnicoTopNavbar = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const usuario = useAuthStore((state) => state.usuario);
  const logout = useAuthStore((state) => state.logout);

  const handleLogout = () => {
    logout();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button type="button" onClick={onMenuClick} className="rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 lg:hidden" aria-label="Abrir menú">
            <Menu size={24} />
          </button>
          <span className="text-lg font-bold text-neutral-900">GraffiArt</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => navigate(ROUTES.technicianProfile)} className="flex items-center gap-2 rounded-lg p-2 text-neutral-700 hover:bg-neutral-100" aria-label="Ir a mi perfil">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-sm font-medium text-white">
              {usuario?.nombre?.[0]?.toUpperCase() || "T"}
            </span>
            <span className="hidden text-sm font-medium sm:block">{usuario?.nombre || "Técnico"}</span>
          </button>
          <button type="button" onClick={handleLogout} className="flex items-center gap-2 rounded-lg p-2 text-sm font-medium text-red-600 hover:bg-red-50" aria-label="Cerrar sesión">
            <LogOut size={18} />
            <span className="hidden sm:inline">Cerrar sesión</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default TecnicoTopNavbar;
