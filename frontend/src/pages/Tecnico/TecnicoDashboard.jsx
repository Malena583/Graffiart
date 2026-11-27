import { Link } from "react-router";
import { useCallback } from "react";
import { PackageCheck, Truck, CircleCheck, ListChecks } from "lucide-react";
import Feedback from "../../components/Feedback/Feedback";
import useFetch from "../../hooks/useFetch";
import { listarMisPedidosTecnico } from "../../services/pedidoTecnicoService";
import { ROUTES } from "../../constants/ROUTES";

const CARD_CONFIG = [
  { estado: "EN_PREPARACION", title: "En preparación", icon: PackageCheck, to: ROUTES.technicianOrders, className: "border-amber-200 bg-amber-50" },
  { estado: "ENVIADO", title: "Enviados", icon: Truck, to: ROUTES.technicianSent, className: "border-blue-200 bg-blue-50" },
  { estado: "ENTREGADO", title: "Entregados", icon: CircleCheck, to: ROUTES.technicianDelivered, className: "border-emerald-200 bg-emerald-50" },
];

const TecnicoDashboard = () => {
  const fetchPedidos = useCallback(() => listarMisPedidosTecnico(), []);
  const { data, error, loading, reload } = useFetch(
    "tecnico-mis-pedidos-dashboard",
    fetchPedidos,
    "No se pudieron cargar tus pedidos."
  );
  const pedidos = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-semibold text-neutral-900">Dashboard técnico</h1>
        <p className="mt-1 text-sm text-neutral-500">Resumen de tus pedidos asignados.</p>
      </header>

      {error && <Feedback type="error">{error}</Feedback>}
      {loading && <p className="rounded-xl bg-white p-6 text-sm text-neutral-500">Cargando tus pedidos...</p>}

      {!loading && !error && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {CARD_CONFIG.map(({ estado, title, icon: Icon, to, className }) => (
            <Link
              key={estado}
              to={to}
              className={`rounded-2xl border p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${className}`}
            >
              <div className="flex items-center justify-between">
                <Icon size={24} className="text-neutral-700" aria-hidden="true" />
                <span className="text-3xl font-bold text-neutral-900">
                  {pedidos.filter((pedido) => pedido.estado === estado).length}
                </span>
              </div>
              <p className="mt-3 font-semibold text-neutral-900">{title}</p>
            </Link>
          ))}
        </div>
      )}

      <Link
        to={ROUTES.technicianOrders}
        className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-5 text-sm font-semibold text-neutral-900 shadow-sm hover:border-neutral-300"
      >
        <ListChecks size={22} />
        Acceder a mis pedidos
      </Link>

      {!loading && !error && (
        <button
          type="button"
          onClick={reload}
          className="cursor-pointer rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
        >
          Actualizar resumen
        </button>
      )}
    </div>
  );
};

export default TecnicoDashboard;
