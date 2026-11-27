import { useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import {
  COLOR_FORM,
  COLOR_MESSAGES as M,
  COLOR_PANTONE_PATTERN,
} from "../../constants/COLORES";
import { MESSAGES } from "../../constants/MESSAGES";
import useCrudResource from "../../hooks/useCrudResource";
import { colorSchema } from "../../schemas/color";
import colorService from "../../services/colorService";
import { getErrorMessage } from "../../utils/errors";
import ColorFormModal from "./ColorFormModal";
import PantoneExplorerModal from "./PantoneExplorerModal";

const toFormValues = (color) => ({
  nombre: color.nombre,
  codigoPantone: color.codigoPantone ?? "",
  activo: String(color.activo),
});

const mapError = (error, fallback) => {
  if ([401, 403].includes(error?.response?.status)) return M.authError;
  return getErrorMessage(error, fallback);
};

const AdminColores = () => {
  const crud = useCrudResource({
    key: "colores",
    service: colorService,
    schema: colorSchema,
    initialValues: COLOR_FORM.initialValues,
    toFormValues,
    messages: M,
    mapError,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [explorerOpen, setExplorerOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");

  const clearStatus = () => {
    setStatusMessage("");
    setStatusError("");
  };

  const openCreate = () => {
    clearStatus();
    crud.cancelEdit(); // limpia el formulario y los avisos anteriores
    setFormOpen(true);
  };

  const openExplorer = () => {
    clearStatus();
    setExplorerOpen(true);
  };

  const closeExplorer = () => setExplorerOpen(false);

  // Solo se transfieren codigoPantone y nombre: el HEX y las etiquetas del
  // explorador nunca llegan al formulario ni al backend.
  const selectCatalogReference = (reference) => {
    clearStatus();
    setExplorerOpen(false);
    crud.startCreate({
      codigoPantone: reference.codigoPantone,
      ...(reference.nombre && { nombre: reference.nombre }),
    });
    setFormOpen(true);
  };

  const openEdit = (color) => {
    clearStatus();
    crud.startEdit(color);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    crud.cancelEdit();
    setFormOpen(false);
  };

  const handleSubmit = async (event) => {
    clearStatus();
    setSaving(true);
    const saved = await crud.onSubmit(event);
    setSaving(false);
    // Si falla, el modal queda abierto con los datos que el usuario escribió
    if (saved) setFormOpen(false);
  };

  // Activa o desactiva sin eliminar: las referencias existentes se conservan.
  const handleToggle = async (color) => {
    clearStatus();
    setTogglingId(color.id);
    try {
      await colorService.cambiarEstado(color.id, !color.activo);
      setStatusMessage(
        color.activo ? M.deactivated(color.nombre) : M.activated(color.nombre),
      );
      crud.reload();
    } catch (error) {
      setStatusError(mapError(error, M.statusError));
    } finally {
      setTogglingId(null);
    }
  };

  const columns = [
    {
      header: COLOR_FORM.columns.name,
      render: (color) => (
        <span className="font-medium text-neutral-900">{color.nombre}</span>
      ),
    },
    {
      header: COLOR_FORM.columns.pantone,
      render: (color) =>
        COLOR_PANTONE_PATTERN.test(color.codigoPantone ?? "") ? (
          color.codigoPantone
        ) : (
          <span className="text-sm text-neutral-500">{M.pendingCode}</span>
        ),
    },
    {
      header: COLOR_FORM.columns.status,
      render: (color) => (
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
            color.activo
              ? "bg-emerald-50 text-emerald-800"
              : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {color.activo ? COLOR_FORM.statusActive : COLOR_FORM.statusInactive}
        </span>
      ),
    },
    {
      header: COLOR_FORM.columns.actions,
      render: (color) => (
        <div className="flex gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openEdit(color)}
            aria-label={`${MESSAGES.actions.edit} ${color.nombre}`}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={color.activo ? "linkDelete" : "linkEdit"}
            onClick={() => handleToggle(color)}
            disabled={
              togglingId === color.id ||
              (!color.activo &&
                !COLOR_PANTONE_PATTERN.test(color.codigoPantone ?? ""))
            }
            aria-label={`${
              color.activo ? COLOR_FORM.deactivate : COLOR_FORM.activate
            } ${color.nombre}`}
          >
            {color.activo ? COLOR_FORM.deactivate : COLOR_FORM.activate}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">
            {COLOR_FORM.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">{M.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="compact" onClick={openExplorer}>
            Explorar Pantone
          </Button>
          <Button variant="compact" onClick={openCreate}>
            {COLOR_FORM.createButton}
          </Button>
        </div>
      </header>

      {!formOpen && crud.error && <Feedback type="error">{crud.error}</Feedback>}
      {statusError && <Feedback type="error">{statusError}</Feedback>}
      {crud.message && <Feedback type="success">{crud.message}</Feedback>}
      {statusMessage && <Feedback type="success">{statusMessage}</Feedback>}

      <DataTable
        columns={columns}
        rows={crud.items}
        empty={crud.loading ? MESSAGES.loading : COLOR_FORM.emptyText}
      />

      <PantoneExplorerModal
        open={explorerOpen}
        onClose={closeExplorer}
        onSelect={selectCatalogReference}
      />

      {formOpen && (
        <ColorFormModal
          editing={Boolean(crud.editingId)}
          values={crud.values}
          onChange={crud.onChange}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          saving={saving}
          error={crud.error}
        />
      )}
    </div>
  );
};

export default AdminColores;
