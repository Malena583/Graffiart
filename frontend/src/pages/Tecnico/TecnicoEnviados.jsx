import Feedback from "../../components/Feedback/Feedback";
import { useCallback } from "react";
import TecnicoPedidosTable from "../../components/TecnicoPedidos/TecnicoPedidosTable";
import useFetch from "../../hooks/useFetch";
import { listarMisPedidosTecnico } from "../../services/pedidoTecnicoService";

const TecnicoEnviados = () => {
  const fetchPedidos = useCallback(() => listarMisPedidosTecnico("ENVIADO"), []);
  const { data, error, loading, reload } = useFetch(
    "tecnico-pedidos-enviados",
    fetchPedidos,
    "No se pudieron cargar los pedidos enviados."
  );
  const pedidos = Array.isArray(data) ? data : [];

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-semibold text-neutral-900">Enviados</h1>
        <p className="mt-1 text-sm text-neutral-500">Pedidos propios en estado Enviado.</p>
      </header>
      {error && <Feedback type="error">{error}</Feedback>}
      <TecnicoPedidosTable pedidos={pedidos} loading={loading} emptyText="No tenés pedidos enviados." />
      <div className="flex justify-end">
        <button type="button" onClick={reload} className="cursor-pointer rounded-lg border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold hover:bg-neutral-50">Actualizar lista</button>
      </div>
    </div>
  );
};

export default TecnicoEnviados;
