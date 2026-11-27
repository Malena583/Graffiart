import { LayoutDashboard, PackageCheck, Truck, CircleCheck, UserRound, X } from "lucide-react";
import { NavLink } from "react-router";
import { ROUTES } from "../../constants/ROUTES";

const ITEMS = [
  { label: "Dashboard", to: ROUTES.technician, icon: LayoutDashboard, exact: true },
  { label: "Mis pedidos", to: ROUTES.technicianOrders, icon: PackageCheck },
  { label: "Enviados", to: ROUTES.technicianSent, icon: Truck },
  { label: "Entregados", to: ROUTES.technicianDelivered, icon: CircleCheck },
  { label: "Mi perfil", to: ROUTES.technicianProfile, icon: UserRound },
];

const TecnicoSidebar = ({ isOpen, onClose }) => (
  <aside
    className={`fixed inset-y-0 left-0 z-40 flex w-64 transform flex-col bg-neutral-900 transition-transform duration-300 ${
      isOpen ? "translate-x-0" : "-translate-x-full"
    } lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 lg:z-auto`}
  >
    <div className="flex h-16 items-center justify-between border-b border-neutral-800 px-5">
      <NavLink to={ROUTES.technician} onClick={onClose} className="text-lg font-semibold text-white">
        GraffiArt Técnico
      </NavLink>
      <button type="button" onClick={onClose} className="p-2 text-neutral-400 lg:hidden" aria-label="Cerrar menú">
        <X size={24} />
      </button>
    </div>
    <nav className="flex-1 py-4" aria-label="Navegación del técnico">
      <ul className="space-y-1 px-3">
        {ITEMS.map(({ label, to, icon: Icon, exact }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={exact}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-neutral-800 text-white"
                    : "text-neutral-400 hover:bg-neutral-800 hover:text-white"
                }`
              }
            >
              <Icon size={20} aria-hidden="true" />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  </aside>
);

export default TecnicoSidebar;
