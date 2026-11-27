import { Outlet, useLocation } from "react-router";
import { ROUTES } from "../../constants/ROUTES";
import Footer from "../Footer/Footer";
import Navbar from "../Navbar/Navbar";

// Estructura común de todas las páginas: navbar arriba, el contenido de la página en el medio y el footer abajo.
const Layout = () => {
  const { pathname } = useLocation();
  const footerHidden = [ROUTES.login, ROUTES.register].includes(pathname);

  return (
    <div
      className={`public-shell${footerHidden ? " public-shell--footer-hidden" : ""}`}
    >
      <div className="public-content">
        <Navbar />
        <div className="flex flex-1 flex-col">
          <Outlet />
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default Layout;
