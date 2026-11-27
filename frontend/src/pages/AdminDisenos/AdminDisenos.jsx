import { useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import {
  DISENO_FORM,
  DISENO_MESSAGES as M,
} from "../../constants/DISENOS";
import { MESSAGES } from "../../constants/MESSAGES";
import useCrudResource from "../../hooks/useCrudResource";
import useFetch from "../../hooks/useFetch";
import { disenoGabineteSchema } from "../../schemas/disenoGabinete";
import disenoGabineteService from "../../services/disenoGabineteService";
import tamanoService from "../../services/tamanoService";
import { getErrorMessage } from "../../utils/errors";
import DisenoFormModal from "./DisenoFormModal";
import UbicacionesDisenoModal from "./UbicacionesDisenoModal";

const toFormValues = (diseno) => ({
  nombre: diseno.nombre,
  descripcion: diseno.descripcion ?? "",
  activo: String(diseno.activo),
  tamanos: (diseno.tamanos ?? []).map((tamano) => tamano.codigo),
  // El SVG guardado no se reenvía: solo se envía si se elige un archivo nuevo
  svg: "",
  svgNombreArchivo: diseno.svgNombreArchivo ?? "",
  tieneSvg: String(Boolean(diseno.tieneSvg ?? diseno.svg)),
});

const mapError = (error, fallback) => {
  if ([401, 403].includes(error?.response?.status)) return M.authError;
  return getErrorMessage(error, fallback);
};

const AdminDisenos = () => {
  const crud = useCrudResource({
    key: "disenos-catalogo",
    service: disenoGabineteService,
    schema: disenoGabineteSchema,
    initialValues: DISENO_FORM.initialValues,
    toFormValues,
    messages: M,
    mapError,
  });

  // Tamaños disponibles para asignar a cada diseño
  const {
    data: tamanosData,
    error: tamanosError,
    reload: reloadTamanos,
  } = useFetch("tamanos-para-disenos", tamanoService.listar, M.sizesLoadError);
  const tamanos = tamanosData ?? [];

  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [svgActual, setSvgActual] = useState("");
  const [loadingId, setLoadingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusError, setStatusError] = useState("");
  const [disenoUbicaciones, setDisenoUbicaciones] = useState(null);

  const clearStatus = () => {
    setStatusMessage("");
    setStatusError("");
  };

  const openCreate = () => {
    clearStatus();
    crud.cancelEdit(); // limpia el formulario y los avisos anteriores
    setSvgActual("");
    reloadTamanos();
    setFormOpen(true);
  };

  // El listado no trae el SVG (es pesado): se pide el detalle antes de editar
  const openEdit = async (diseno) => {
    clearStatus();
    setLoadingId(diseno.id);
    try {
      const detalle = await disenoGabineteService.obtener(diseno.id);
      crud.startEdit(detalle);
      setSvgActual(detalle.svg ?? "");
      reloadTamanos();
      setFormOpen(true);
    } catch (error) {
      setStatusError(mapError(error, M.loadDetailError));
    } finally {
      setLoadingId(null);
    }
  };

  const closeForm = () => {
    if (saving) return;
    crud.cancelEdit();
    setSvgActual("");
    setFormOpen(false);
  };

  const handleSubmit = async (event) => {
    clearStatus();
    setSaving(true);
    const saved = await crud.onSubmit(event);
    setSaving(false);
    // Si falla, el modal queda abierto con los datos que el usuario escribió
    if (saved) {
      setSvgActual("");
      setFormOpen(false);
    }
  };

  // Activa o desactiva sin eliminar: las referencias existentes se conservan.
  const handleToggle = async (diseno) => {
    clearStatus();
    setTogglingId(diseno.id);
    try {
      await disenoGabineteService.cambiarEstado(diseno.id, !diseno.activo);
      setStatusMessage(
        diseno.activo ? M.deactivated(diseno.nombre) : M.activated(diseno.nombre),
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
      header: DISENO_FORM.columns.name,
      render: (diseno) => (
        <div>
          <p className="font-medium text-neutral-900">{diseno.nombre}</p>
          {diseno.descripcion && (
            <p className="mt-0.5 max-w-xs truncate text-xs text-neutral-500">
              {diseno.descripcion}
            </p>
          )}
        </div>
      ),
    },
    {
      header: DISENO_FORM.columns.sizes,
      render: (diseno) =>
        diseno.tamanos.length === 0 ? (
          <span className="text-xs text-neutral-400">{DISENO_FORM.noSizes}</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {diseno.tamanos.map((tamano) => (
              <span
                key={tamano.codigo}
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  tamano.activo
                    ? "bg-neutral-100 text-neutral-700"
                    : "bg-neutral-50 text-neutral-400 line-through"
                }`}
              >
                {tamano.nombre}
              </span>
            ))}
          </div>
        ),
    },
    {
      header: DISENO_FORM.columns.views,
      render: (diseno) =>
        diseno.resumen ? (
          <span className="text-xs text-neutral-600">
            {DISENO_FORM.zones(diseno.resumen.totalZonas)} ·{" "}
            {DISENO_FORM.slots(diseno.resumen.totalSlots)}
          </span>
        ) : (
          <span className="text-xs text-neutral-400">{DISENO_FORM.noSvg}</span>
        ),
    },
    {
      header: DISENO_FORM.columns.locations,
      render: (diseno) => (
        <Button
          variant="linkEdit"
          onClick={() => setDisenoUbicaciones(diseno)}
          aria-label={`${DISENO_FORM.locationsButton} ${diseno.nombre}`}
        >
          {DISENO_FORM.locationsButton}
        </Button>
      ),
    },
    {
      header: DISENO_FORM.columns.status,
      render: (diseno) => (
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
            diseno.activo
              ? "bg-emerald-50 text-emerald-800"
              : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {diseno.activo ? DISENO_FORM.statusActive : DISENO_FORM.statusInactive}
        </span>
      ),
    },
    {
      header: DISENO_FORM.columns.actions,
      render: (diseno) => (
        <div className="flex gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openEdit(diseno)}
            disabled={loadingId === diseno.id}
            aria-label={`${MESSAGES.actions.edit} ${diseno.nombre}`}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={diseno.activo ? "linkDelete" : "linkEdit"}
            onClick={() => handleToggle(diseno)}
            disabled={togglingId === diseno.id}
            aria-label={`${
              diseno.activo ? DISENO_FORM.deactivate : DISENO_FORM.activate
            } ${diseno.nombre}`}
          >
            {diseno.activo ? DISENO_FORM.deactivate : DISENO_FORM.activate}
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
            {DISENO_FORM.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">{M.subtitle}</p>
        </div>
        <Button variant="compact" onClick={openCreate}>
          {DISENO_FORM.createButton}
        </Button>
      </header>

      {!formOpen && crud.error && <Feedback type="error">{crud.error}</Feedback>}
      {tamanosError && <Feedback type="error">{tamanosError}</Feedback>}
      {statusError && <Feedback type="error">{statusError}</Feedback>}
      {crud.message && <Feedback type="success">{crud.message}</Feedback>}
      {statusMessage && <Feedback type="success">{statusMessage}</Feedback>}

      <DataTable
        columns={columns}
        rows={crud.items}
        empty={crud.loading ? MESSAGES.loading : DISENO_FORM.emptyText}
      />

      {formOpen && (
        <DisenoFormModal
          editing={Boolean(crud.editingId)}
          values={crud.values}
          onChange={crud.onChange}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          saving={saving}
          error={crud.error}
          tamanos={tamanos}
          svgActual={svgActual}
        />
      )}
      {disenoUbicaciones && (
        <UbicacionesDisenoModal
          diseno={disenoUbicaciones}
          onClose={() => setDisenoUbicaciones(null)}
        />
      )}
    </div>
  );
};

export default AdminDisenos;