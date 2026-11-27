import { Camera, UsersRound } from "lucide-react";
import { Link, useLocation } from "react-router";
import { FOOTER } from "../../constants/FOOTER";
import { ROUTES } from "../../constants/ROUTES";
import GraffiartLink from "../GraffiartLink/GraffiartLink";

// Pie de página con links útiles, redes y datos de envío. No se muestra en login ni registro.
const Footer = () => {
  const location = useLocation();
  const isLoginOrRegister = [ROUTES.login, ROUTES.register].includes(
    location.pathname,
  );

  if (isLoginOrRegister) return null;

  return (
    <footer className="public-footer">
      <div className="public-footer__inner">
        <div className="public-footer__top">
          <div>
            <GraffiartLink className="text-xl font-bold text-white" />
            <p className="public-footer__description">{FOOTER.description}</p>
          </div>
          <div className="public-footer__social">
            <a
              href={FOOTER.social.instagramUrl}
              aria-label={FOOTER.social.instagram}
            >
              <Camera size={20} aria-hidden="true" />
            </a>
            <a
              href={FOOTER.social.facebookUrl}
              aria-label={FOOTER.social.facebook}
            >
              <UsersRound size={20} aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="public-footer__columns">
          {FOOTER.columns.map(({ title, links }) => (
            <section key={title}>
              <h2>{title}</h2>
              <ul>
                {links.map(({ label, to }) => (
                  <li key={to}>
                    <Link to={to}>{label}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="public-footer__copyright">
          © {new Date().getFullYear()} {FOOTER.copyright}
        </p>
      </div>
    </footer>
  );
};

export default Footer;