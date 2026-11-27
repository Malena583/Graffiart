import { useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import StockMovementModal from "../../components/StockMovementModal/StockMovementModal";
import {
  INVENTARIO_ADMIN,
  MATERIAL_ADMIN,
  MATERIAL_MESSAGES as MM,
  STOCK_FORM,
  getMaterialTypeLabel,
} from "../../constants/MATERIALES";
import { MESSAGES } from "../../constants/MESSAGES";
import useFetch from "../../hooks/useFetch";
import { listarMateriales } from "../../services/materialService";

const M = MESSAGES.admin.materiales;

// Inventario: consulta de existencias (materiales y accesorios) y registro de
// movimientos de stock. Los datos de los artículos se administran en Materiales
// y Accesorios; aquí solo se mueve el stock.
const Inventario = () => {
  const { data, loading, error, reload } = useFetch(
    "inventario",
    listarMateriales,
    M.loadError,
  );
  const items = data ?? [];

  // stockModal: null (cerrado) o { material } -> material null = elegir de la lista
  const [stockModal, setStockModal] = useState(null);
  const [notice, setNotice] = useState(null); // { type, text }

  // El backend no permite mover el stock de artículos inactivos
  const movibles = items.filter((item) => item.activo);

  const openStockModal = (material = null) => {
    setNotice(null);
    setStockModal({ material });
  };

  const handleStockSaved = (nuevoStock, material) => {
    setNotice({
      type: "success",
      text: MM.stockUpdated(material.nombre, nuevoStock, material.unidadMedida),
    });
    setStockModal(null);
    reload();
  };

  const lowStock = items.filter((item) => item.stockActual < item.stockMinimo);

  const C = MATERIAL_ADMIN.columns;

  const columns = [
    { header: C.code, key: "codigo" },
    { header: C.name, key: "nombre" },
    {
      header: C.type,
      render: (m) => (
        <span className="rounded-full bg-blue-100 px-2 py-1 text-xs text-blue-700">
          {getMaterialTypeLabel(m.categoria)}
        </span>
      ),
    },
    { header: C.unit, key: "unidadMedida" },
    {
      header: C.currentStock,
      render: (m) => {
        const bajo = m.stockActual < m.stockMinimo;
        return (
          <div>
            <span className={bajo ? "font-medium text-red-700" : undefined}>
              {m.stockActual} {m.unidadMedida}
            </span>
            {bajo && (
              <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
                {MATERIAL_ADMIN.lowStockBadge}
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: C.minStock,
      render: (m) => `${m.stockMinimo} ${m.unidadMedida}`,
    },
    {
      header: C.status,
      render: (m) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            m.activo
              ? "bg-green-100 text-green-800"
              : "bg-neutral-200 text-neutral-600"
          }`}
        >
          {m.activo
            ? MATERIAL_ADMIN.statusActive
            : MATERIAL_ADMIN.statusInactive}
        </span>
      ),
    },
    {
      header: C.actions,
      render: (m) => (
        <div className="flex gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openStockModal(m)}
            disabled={!m.activo}
            title={!m.activo ? MM.stockInactive : undefined}
          >
            {MATERIAL_ADMIN.stockAction}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">{M.title}</h1>
          <p className="mt-1 text-sm text-neutral-500">
            {INVENTARIO_ADMIN.subtitle}
          </p>
        </div>
        <Button
          variant="compact"
          onClick={() => openStockModal()}
          disabled={movibles.length === 0}
        >
          {STOCK_FORM.openButton}
        </Button>
      </header>
      {error && <Feedback type="error">{error}</Feedback>}
      {notice && <Feedback type={notice.type}>{notice.text}</Feedback>}

      {lowStock.length > 0 && (
        <Feedback type="warning">
          <h2 className="mb-2 font-semibold">{M.lowStock}</h2>
          <ul className="space-y-1">
            {lowStock.map((material) => (
              <li key={material.id}>
                <strong>{material.nombre}</strong>: stock actual{" "}
                {material.stockActual} {material.unidadMedida}, mínimo{" "}
                {material.stockMinimo} {material.unidadMedida}.
              </li>
            ))}
          </ul>
        </Feedback>
      )}

      <DataTable
        columns={columns}
        rows={items}
        empty={loading ? MESSAGES.loading : INVENTARIO_ADMIN.emptyText}
      />

      {stockModal && (
        <StockMovementModal
          material={stockModal.material ?? undefined}
          materials={movibles}
          onClose={() => setStockModal(null)}
          onSaved={handleStockSaved}
        />
      )}
    </div>
  );
};

export default Inventario;