import { useState } from "react";
import {
  LayoutDashboard,
  Menu,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const usuario = useAuthStore((state) => state.usuario);
  const cantidad = useCartStore(selectCantidadTotal);
  const isAdmin = usuario?.rol === ROLES.admin;

  const handleSearchQueryChange = (query) => {
    setSearchQuery(query);
    if (!query) setSearchOpen(false);
  };

  const closeMobileMenu = () => setMenuOpen(false);

  return (
    <header className="public-navbar">
      <nav className="public-navbar__inner">
        <GraffiartLink className="text-lg font-semibold text-white" />

        <div className="public-navbar__links">
          {NAVBAR.links.map(({ label, to }) => (
            <NavItem key={to} to={to}>
              {label}
            </NavItem>
          ))}
          {!usuario && (
            <>
              <Link
                to={ROUTES.login}
                className="public-navbar__text-link"
              >
                {NAVBAR.aria.login}
              </Link>
              <Link
                to={ROUTES.register}
                className="public-navbar__text-link"
              >
                {NAVBAR.aria.register}
              </Link>
            </>
          )}
        </div>

        <div
          className={`public-navbar__search${searchOpen ? " is-open" : ""}`}
        >
          <SearchPanel
            query={searchQuery}
            onQueryChange={handleSearchQueryChange}
          />
        </div>

        <div className="public-navbar__actions">
          <button
            type="button"
            className="public-navbar__icon-button public-navbar__search-toggle"
            aria-label={searchOpen ? NAVBAR.aria.closeSearch : NAVBAR.aria.search}
            aria-expanded={searchOpen}
            onClick={() => {
              setMenuOpen(false);
              setSearchOpen((open) => !open);
            }}
          >
            {searchOpen ? (
              <X size={19} aria-hidden="true" />
            ) : (
              <Search size={19} aria-hidden="true" />
            )}
          </button>
          {isAdmin && (
            <Link
              to={NAVBAR.backToAdmin.to}
              aria-label={NAVBAR.backToAdmin.label}
              className="public-navbar__icon-button"
            >
              <LayoutDashboard size={16} aria-hidden="true" />
              <span className="hidden 2xl:inline">
                {NAVBAR.backToAdmin.label}
              </span>
            </Link>
          )}
          <Link
            to={ROUTES.profile}
            aria-label={NAVBAR.aria.profile}
            title={usuario?.nombre}
            className="public-navbar__icon-button"
          >
            <UserRound size={19} aria-hidden="true" />
            <span className="hidden 2xl:inline">{NAVBAR.aria.profile}</span>
          </Link>
          <Link
            to={ROUTES.cart}
            aria-label={NAVBAR.aria.cart}
            className="public-navbar__icon-button relative"
          >
            <ShoppingBag size={19} aria-hidden="true" />
            {cantidad > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold">
                {cantidad}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="public-navbar__icon-button public-navbar__menu-toggle"
            aria-label={menuOpen ? NAVBAR.aria.closeMenu : NAVBAR.aria.openMenu}
            aria-expanded={menuOpen}
            onClick={() => {
              setSearchOpen(false);
              setMenuOpen((open) => !open);
            }}
          >
            {menuOpen ? (
              <X size={20} aria-hidden="true" />
            ) : (
              <Menu size={20} aria-hidden="true" />
            )}
          </button>
        </div>

        {menuOpen && (
          <div className="public-navbar__mobile-menu">
            {NAVBAR.links.map(({ label, to }) => (
              <Link
                key={to}
                to={to}
                onClick={closeMobileMenu}
                className="public-navbar__mobile-link"
              >
                {label}
              </Link>
            ))}
            {!usuario && (
              <>
                <Link
                  to={ROUTES.login}
                  onClick={closeMobileMenu}
                  className="public-navbar__mobile-link"
                >
                  {NAVBAR.aria.login}
                </Link>
                <Link
                  to={ROUTES.register}
                  onClick={closeMobileMenu}
                  className="public-navbar__mobile-link"
                >
                  {NAVBAR.aria.register}
                </Link>
              </>
            )}
          </div>
        )}
      </nav>
    </header>
  );
};

export default Navbar;
