import { useNavigate } from "react-router";
import Button from "../Button/Button";
import DataTable from "../DataTable/DataTable";
import { ESTADO_PEDIDO_LABELS } from "../../constants/DASHBOARD";
import { ROUTES } from "../../constants/ROUTES";

const EstadoBadge = ({ estado }) => (
  <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-700">
    {ESTADO_PEDIDO_LABELS[estado] ?? estado}
  </span>
);

const TecnicoPedidosTable = ({ pedidos, loading, emptyText }) => {
  const navigate = useNavigate();
  const columns = [
    {
      header: "Código",
      render: (pedido) => (
        <span className="font-semibold text-neutral-900">{pedido.codigoPedido}</span>
      ),
    },
    {
      header: "Cliente",
      render: (pedido) => <span>{pedido.clienteNombre}</span>,
    },
    {
      header: "Fecha",
      render: (pedido) =>
        pedido.createdAt
          ? new Date(pedido.createdAt).toLocaleDateString("es-AR")
          : "Sin fecha",
    },
    {
      header: "Estado",
      render: (pedido) => <EstadoBadge estado={pedido.estado} />,
    },
    {
      header: "Acciones",
      render: (pedido) => (
        <Button
          variant="compact"
          onClick={() => navigate(ROUTES.technicianOrderDetail(pedido.id))}
        >
          Ver detalle
        </Button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={pedidos}
      empty={loading ? "Cargando pedidos..." : emptyText}
    />
  );
};

export { EstadoBadge };
export default TecnicoPedidosTable;
