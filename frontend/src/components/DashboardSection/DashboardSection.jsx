// frontend/src/components/DashboardSection/DashboardSection.jsx
import Feedback from "../Feedback/Feedback";
import { MESSAGES } from "../../constants/MESSAGES";

const PANEL_CLASSES =
  "rounded-xl bg-neutral-50 p-6 text-center text-sm text-neutral-500";

// Tarjeta del Dashboard: título, contador y contenido (lista o tarjetas), con
// sus estados de carga, error y vacío.
// Props:
//   title: título de la sección
//   description: texto breve que explica qué muestra la sección
//   count: cantidad de elementos que se muestran
//   loading: true mientras se cargan los datos
//   error: mensaje de error (si la carga falló)
//   emptyText: mensaje cuando no hay elementos
//   children: el contenido
const DashboardSection = ({
  title,
  description,
  count,
  loading,
  error,
  emptyText,
  children,
}) => {
  const renderContent = () => {
    if (error) return <Feedback type="error">{error}</Feedback>;
    if (loading) return <p className={PANEL_CLASSES}>{MESSAGES.loading}</p>;
    if (count === 0) return <p className={PANEL_CLASSES}>{emptyText}</p>;
    return children;
  };

  return (
    <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
      <header>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-semibold text-neutral-900">{title}</h2>
          {!loading && !error && (
            <span className="rounded-full bg-neutral-900 px-2.5 py-0.5 text-xs font-semibold text-white">
              {count}
            </span>
          )}
        </div>
        {description && (
          <p className="mt-1 text-sm text-neutral-500">{description}</p>
        )}
      </header>

      {renderContent()}
    </section>
  );
};

export default DashboardSection;