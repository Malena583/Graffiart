import { useEffect, useRef, useState } from "react";
import { LayoutDashboard, ShoppingBag, UserRound } from "lucide-react";
import { Link } from "react-router";
import { ROLES } from "../../constants/APP";
import { NAVBAR } from "../../constants/NAVBAR";
import { ROUTES } from "../../constants/ROUTES";
import useFetch from "../../hooks/useFetch";
import { listarCategorias } from "../../services/categoriaService";
import { selectCantidadTotal, useCartStore } from "../../store/cartStore";
import { useAuthStore } from "../../store/authStore";
import GraffiartLink from "../GraffiartLink/GraffiartLink";
import NavItem from "../NavItem/NavItem";
import SearchPanel from "./SearchPanel";

const Navbar = () => {
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const hoverTimeout = useRef(null);
  const usuario = useAuthStore((state) => state.usuario);
  const cantidad = useCartStore(selectCantidadTotal);
  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
    reload: reloadCategories,
  } = useFetch(
    "navbar-categories",
    listarCategorias,
    NAVBAR.categories.error,
  );
  const isAdmin = usuario?.rol === ROLES.admin;

  const openCategories = () => {
    if (!categoriesOpen) {
      setSearchQuery("");
      setCategoriesOpen(true);
      reloadCategories();
    }
  };

  const toggleCategories = () => {
    clearTimeout(hoverTimeout.current);
    if (categoriesOpen) {
      setCategoriesOpen(false);
      return;
    }
    openCategories();
  };

  const handleCategoriesMouseEnter = () => {
    hoverTimeout.current = setTimeout(openCategories, 100);
  };

  const handleCategoriesMouseLeave = () => {
    clearTimeout(hoverTimeout.current);
    setCategoriesOpen(false);
  };

  useEffect(
    () => () => clearTimeout(hoverTimeout.current),
    [],
  );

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
          <div
            className="relative flex h-10 items-center xl:h-full"
            onMouseEnter={handleCategoriesMouseEnter}
            onMouseLeave={handleCategoriesMouseLeave}
          >
            <button
              type="button"
              aria-haspopup="true"
              aria-expanded={categoriesOpen}
              onClick={toggleCategories}
              className={`relative flex h-full items-center text-sm transition-colors ${
                categoriesOpen
                  ? "font-semibold text-white after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:bg-white xl:after:bottom-5"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              {NAVBAR.categories.label}
            </button>
            {categoriesOpen && (
              <div
                role="menu"
                className="absolute top-full left-1/2 z-50 min-w-52 -translate-x-1/2 rounded-xl border border-neutral-200 bg-white p-2 text-neutral-900 shadow-lg"
              >
                {categoriesLoading ? (
                  <p className="px-4 py-2 text-sm text-neutral-500">
                    {NAVBAR.categories.loading}
                  </p>
                ) : categoriesError ? (
                  <p className="px-4 py-2 text-sm text-red-600" role="status">
                    {categoriesError}
                  </p>
                ) : categories?.length ? (
                  categories.map((category) => (
                    <Link
                      key={category.id}
                      to={`${ROUTES.products}?categoria=${encodeURIComponent(category.id)}`}
                      role="menuitem"
                      onClick={() => setCategoriesOpen(false)}
                      className="block rounded-lg px-4 py-2 text-sm hover:bg-neutral-100"
                    >
                      {category.nombre}
                    </Link>
                  ))
                ) : (
                  <p className="px-4 py-2 text-sm text-neutral-500" role="status">
                    {NAVBAR.categories.empty}
                  </p>
                )}
              </div>
            )}
          </div>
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
            onFocus={() => setCategoriesOpen(false)}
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
