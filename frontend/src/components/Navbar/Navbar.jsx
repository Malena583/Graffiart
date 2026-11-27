import { useState } from "react";
import { LayoutDashboard, ShoppingBag, UserRound } from "lucide-react";
import { Link } from "react-router";
import { ROLES } from "../../constants/APP";
import { NAVBAR } from "../../constants/NAVBAR";
import { ROUTES } from "../../constants/ROUTES";
import { selectCantidadTotal, useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import GraffiartLink from "../GraffiartLink/GraffiartLink";
import NavItem from "../NavItem/NavItem";
import SearchPanel from "./SearchPanel";

const Navbar = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const usuario = useAuthStore((state) => state.usuario);
  const cantidad = useCartStore(selectCantidadTotal);
  const isAdmin = usuario?.rol === ROLES.admin;

  return (
    <header className="px-4 pt-4">
      <nav className="grid min-h-[76px] grid-cols-[auto_1fr] items-center gap-x-3 gap-y-3 rounded-xl bg-neutral-900 px-4 py-3 sm:px-6 xl:flex xl:h-[76px] xl:justify-between xl:gap-6 xl:px-8 xl:py-0">
        <GraffiartLink className="text-lg font-semibold text-white" />

        <div className="col-span-2 row-start-2 flex min-h-10 flex-wrap items-center justify-center gap-x-4 gap-y-1 xl:col-span-1 xl:row-start-auto xl:h-[76px] xl:flex-nowrap xl:gap-6">
          {NAVBAR.links.map(({ label, to }) => (
            <NavItem key={to} to={to}>
              {label}
            </NavItem>
          ))}
          {!usuario && (
            <>
              <Link
                to={ROUTES.login}
                className="flex h-10 items-center whitespace-nowrap text-sm text-neutral-400 transition-colors hover:text-white"
              >
                {NAVBAR.aria.login}
              </Link>
              <Link
                to={ROUTES.register}
                className="flex h-10 items-center whitespace-nowrap text-sm text-neutral-400 transition-colors hover:text-white"
              >
                {NAVBAR.aria.register}
              </Link>
            </>
          )}
        </div>

        <div className="col-span-2 row-start-3 min-w-0 xl:col-span-1 xl:row-start-auto xl:w-64 xl:shrink-0">
          <SearchPanel
            query={searchQuery}
            onQueryChange={setSearchQuery}
          />
        </div>

        <div className="col-start-2 row-start-1 flex items-center justify-end gap-2 text-white sm:gap-3 xl:col-start-auto xl:row-start-auto">
          {isAdmin && (
            <Link
              to={NAVBAR.backToAdmin.to}
              aria-label={NAVBAR.backToAdmin.label}
              className="flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/30 px-2 py-1.5 text-xs font-semibold transition hover:bg-white/10 sm:px-3"
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              <span className="hidden sm:inline">{NAVBAR.backToAdmin.label}</span>
            </Link>
          )}
          <Link
            to={ROUTES.profile}
            aria-label={NAVBAR.aria.profile}
            title={usuario?.nombre}
            className="flex items-center gap-2 whitespace-nowrap rounded-lg p-2 transition hover:bg-white/10 hover:text-neutral-300"
          >
            <UserRound size={19} aria-hidden="true" />
            {usuario && (
              <span className="hidden text-sm sm:inline">
                {NAVBAR.aria.profile}
              </span>
            )}
          </Link>
          <Link
            to={ROUTES.cart}
            aria-label={NAVBAR.aria.cart}
            className="relative rounded-lg p-2 transition hover:bg-white/10 hover:text-neutral-300"
          >
            <ShoppingBag size={19} aria-hidden="true" />
            {cantidad > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold">
                {cantidad}
              </span>
            )}
          </Link>
        </div>
      </nav>
    </header>
  );
};

export default Navbar;
