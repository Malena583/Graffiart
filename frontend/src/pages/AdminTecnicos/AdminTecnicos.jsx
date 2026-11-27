import { useState } from "react";
import Button from "../../components/Button/Button";
import ConfirmDialog from "../../components/ConfirmDialog/ConfirmDialog";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import { LOCALE } from "../../constants/APP";
import { MESSAGES } from "../../constants/MESSAGES";
import {
  TECNICO_FORM,
  TECNICO_MESSAGES as M,
} from "../../constants/TECNICOS";
import useCrudResource from "../../hooks/useCrudResource";
import { tecnicoSchema } from "../../schemas/tecnico";
import tecnicoService from "../../services/tecnicoService";
import { getErrorMessage } from "../../utils/errors";
import TecnicoDetalleModal from "./TecnicoDetalleModal";
import TecnicoFormModal from "./TecnicoFormModal";

// La contraseña nunca se carga en el formulario: al editar queda vacía
const toFormValues = (tecnico) => ({
  nombre: tecnico.nombre,
  apellido: tecnico.apellido,
  email: tecnico.email,
  telefono: tecnico.telefono ?? "",
  password: "",
  editando: "true",
});

const mapError = (error, fallback) => {
  if ([401, 403].includes(error?.response?.status)) return M.authError;
  return getErrorMessage(error, fallback);
};

const fullName = (tecnico) => `${tecnico.nombre} ${tecnico.apellido}`;

const AdminTecnicos = () => {
  const crud = useCrudResource({
    key: "tecnicos",
    service: tecnicoService,
    schema: tecnicoSchema,
    initialValues: TECNICO_FORM.initialValues,
    toFormValues,
    messages: M,
    mapError,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [loadingId, setLoadingId] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [toDeactivate, setToDeactivate] = useState(null);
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

  const openEdit = (tecnico) => {
    clearStatus();
    crud.startEdit(tecnico);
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

  // Consulta los datos actuales del técnico en el servidor
  const openView = async (tecnico) => {
    clearStatus();
    setLoadingId(tecnico.id);
    try {
      setViewing(await tecnicoService.obtener(tecnico.id));
    } catch (error) {
      setStatusError(mapError(error, M.loadDetailError));
    } finally {
      setLoadingId(null);
    }
  };

  // Activa o desactiva la cuenta (nunca se elimina)
  const changeStatus = async (tecnico) => {
    clearStatus();
    setTogglingId(tecnico.id);
    try {
      await tecnicoService.cambiarEstado(tecnico.id, !tecnico.activo);
      setStatusMessage(
        tecnico.activo
          ? M.deactivated(fullName(tecnico))
          : M.activated(fullName(tecnico)),
      );
      crud.reload();
    } catch (error) {
      setStatusError(mapError(error, M.statusError));
    } finally {
      setTogglingId(null);
    }
  };

  // Desactivar pide confirmación; activar se aplica directamente
  const handleToggle = (tecnico) => {
    if (tecnico.activo) {
      setToDeactivate(tecnico);
    } else {
      changeStatus(tecnico);
    }
  };

  const closeDeactivate = () => {
    if (togglingId === null) setToDeactivate(null);
  };

  const confirmDeactivate = async () => {
    await changeStatus(toDeactivate);
    setToDeactivate(null);
  };

  const columns = [
    {
      header: TECNICO_FORM.columns.name,
      render: (tecnico) => (
        <span className="font-medium text-neutral-900">{fullName(tecnico)}</span>
      ),
    },
    {
      header: TECNICO_FORM.columns.contact,
      render: (tecnico) => (
        <div>
          <p className="break-all">{tecnico.email}</p>
          <p className="text-xs text-neutral-500">
            {tecnico.telefono || TECNICO_FORM.noPhone}
          </p>
        </div>
      ),
    },
    {
      header: TECNICO_FORM.columns.registered,
      render: (tecnico) =>
        tecnico.fechaRegistro
          ? new Date(tecnico.fechaRegistro).toLocaleDateString(LOCALE)
          : "—",
    },
    {
      header: TECNICO_FORM.columns.status,
      render: (tecnico) => (
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
            tecnico.activo
              ? "bg-emerald-50 text-emerald-800"
              : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {tecnico.activo ? TECNICO_FORM.statusActive : TECNICO_FORM.statusInactive}
        </span>
      ),
    },
    {
      header: TECNICO_FORM.columns.actions,
      render: (tecnico) => (
        <div className="flex gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openView(tecnico)}
            disabled={loadingId === tecnico.id}
            aria-label={`${TECNICO_FORM.view} ${fullName(tecnico)}`}
          >
            {TECNICO_FORM.view}
          </Button>
          <Button
            variant="linkEdit"
            onClick={() => openEdit(tecnico)}
            aria-label={`${MESSAGES.actions.edit} ${fullName(tecnico)}`}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={tecnico.activo ? "linkDelete" : "linkEdit"}
            onClick={() => handleToggle(tecnico)}
            disabled={togglingId === tecnico.id}
            aria-label={`${
              tecnico.activo ? TECNICO_FORM.deactivate : TECNICO_FORM.activate
            } ${fullName(tecnico)}`}
          >
            {tecnico.activo ? TECNICO_FORM.deactivate : TECNICO_FORM.activate}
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
            {TECNICO_FORM.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">{M.subtitle}</p>
        </div>
        <Button variant="compact" onClick={openCreate}>
          {TECNICO_FORM.createButton}
        </Button>
      </header>

      {!formOpen && crud.error && <Feedback type="error">{crud.error}</Feedback>}
      {statusError && <Feedback type="error">{statusError}</Feedback>}
      {crud.message && <Feedback type="success">{crud.message}</Feedback>}
      {statusMessage && <Feedback type="success">{statusMessage}</Feedback>}

      <DataTable
        columns={columns}
        rows={crud.items}
        empty={crud.loading ? MESSAGES.loading : TECNICO_FORM.emptyText}
      />

      {formOpen && (
        <TecnicoFormModal
          editing={Boolean(crud.editingId)}
          values={crud.values}
          onChange={crud.onChange}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          saving={saving}
          error={crud.error}
        />
      )}

      {viewing && (
        <TecnicoDetalleModal tecnico={viewing} onClose={() => setViewing(null)} />
      )}

      {toDeactivate && (
        <ConfirmDialog
          title={M.confirmDeactivateTitle}
          confirmLabel={TECNICO_FORM.deactivate}
          onConfirm={confirmDeactivate}
          onCancel={closeDeactivate}
          loading={togglingId !== null}
        >
          <p>{M.confirmDeactivateText(fullName(toDeactivate))}</p>
          <p className="mt-2 text-neutral-500">{M.confirmDeactivateNote}</p>
        </ConfirmDialog>
      )}
    </div>
  );
};

export default AdminTecnicos;