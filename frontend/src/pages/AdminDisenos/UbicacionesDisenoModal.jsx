import { useCallback, useMemo, useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import Modal from "../../components/Modal/Modal";
import TextField from "../../components/TextField/TextField";
import {
  POSICION_MONTAJE_FORM as F,
  POSICION_MONTAJE_MESSAGES as M,
} from "../../constants/DISENOS";
import { MESSAGES } from "../../constants/MESSAGES";
import useFetch from "../../hooks/useFetch";
import { posicionMontajeDisenoSchema } from "../../schemas/posicionMontajeDiseno";
import categoriaAccesorioService from "../../services/categoriaAccesorioService";
import categoriaComponenteService from "../../services/categoriaComponenteService";
import posicionMontajeDisenoService from "../../services/posicionMontajeDisenoService";
import { getErrorMessage } from "../../utils/errors";

const EMPTY_ARRAY = [];

const initialValues = {
  nombre: "",
  slotSvgId: "",
  tipoElemento: "ACCESORIO",
  categoriaId: "",
  anchoMaxCm: "",
  altoMaxCm: "",
  profundidadMaxCm: "",
  cantidadMax: "1",
  activo: "true",
};

const posicionAValores = (posicion) => ({
  nombre: posicion.nombre ?? "",
  slotSvgId: posicion.slotSvgId ?? "",
  tipoElemento: posicion.categoriaAccesorioId ? "ACCESORIO" : "COMPONENTE",
  categoriaId:
    posicion.categoriaAccesorioId ?? posicion.categoriaComponenteId ?? "",
  anchoMaxCm: posicion.anchoMaxCm ?? "",
  altoMaxCm: posicion.altoMaxCm ?? "",
  profundidadMaxCm: posicion.profundidadMaxCm ?? "",
  cantidadMax: String(posicion.cantidadMax ?? 1),
  activo: String(Boolean(posicion.activo)),
});

const categoriaDe = (posicion) =>
  posicion.categoriaAccesorio ?? posicion.categoriaComponente;

const UbicacionesDisenoModal = ({ diseno, onClose }) => {
  const [mostrarInactivas, setMostrarInactivas] = useState(false);
  const [modoFormulario, setModoFormulario] = useState(false);
  const [editando, setEditando] = useState(null);
  const [valores, setValores] = useState(initialValues);
  const [formError, setFormError] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const posicionesFetcher = useCallback(
    () => posicionMontajeDisenoService.listar(diseno.id, true),
    [diseno.id],
  );
  const slotsFetcher = useCallback(
    () => posicionMontajeDisenoService.listarSlotsSvg(diseno.id),
    [diseno.id],
  );
  const {
    data: posicionesData,
    error: posicionesError,
    loading: posicionesLoading,
    reload: reloadPosiciones,
  } = useFetch(
    `ubicaciones-diseno-${diseno.id}`,
    posicionesFetcher,
    M.loadError,
  );
  const {
    data: slotsData,
    error: slotsError,
    loading: slotsLoading,
  } = useFetch(`slots-svg-diseno-${diseno.id}`, slotsFetcher, M.slotsLoadError);
  const {
    data: categoriasAccesoriosData,
    error: categoriasAccesoriosError,
  } = useFetch(
    "categorias-activas-accesorios-ubicaciones",
    categoriaAccesorioService.listar,
    M.categoryLoadError,
  );
  const {
    data: categoriasComponentesData,
    error: categoriasComponentesError,
  } = useFetch(
    "categorias-activas-componentes-ubicaciones",
    categoriaComponenteService.listar,
    M.categoryLoadError,
  );

  const posiciones = posicionesData ?? EMPTY_ARRAY;
  const slots = slotsData ?? EMPTY_ARRAY;
  const categoriasAccesorios = (categoriasAccesoriosData ?? []).filter(
    (categoria) => categoria.activo,
  );
  const categoriasComponentes = (categoriasComponentesData ?? []).filter(
    (categoria) => categoria.activo,
  );
  const categorias =
    valores.tipoElemento === "ACCESORIO"
      ? categoriasAccesorios
      : categoriasComponentes;

  const slotsDisponibles = useMemo(() => {
    const ocupados = new Set(
      posiciones
        .filter((posicion) => posicion.id !== editando?.id)
        .map((posicion) => posicion.slotSvgId),
    );
    return slots.filter((slot) => !ocupados.has(slot));
  }, [editando?.id, posiciones, slots]);

  const posicionesVisibles = mostrarInactivas
    ? posiciones
    : posiciones.filter((posicion) => posicion.activo);

  const abrirCrear = () => {
    setEditando(null);
    setValores({ ...initialValues });
    setFormError("");
    setStatusMessage("");
    setModoFormulario(true);
  };

  const abrirEdicion = (posicion) => {
    setEditando(posicion);
    setValores(posicionAValores(posicion));
    setFormError("");
    setStatusMessage("");
    setModoFormulario(true);
  };

  const cancelarFormulario = () => {
    if (saving) return;
    setModoFormulario(false);
    setEditando(null);
    setFormError("");
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValores((actuales) => ({
      ...actuales,
      [name]: value,
      ...(name === "tipoElemento" ? { categoriaId: "" } : {}),
    }));
    setFormError("");
  };

  const guardar = async (event) => {
    event.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const validado = await posicionMontajeDisenoSchema.validate(valores);
      const {
        tipoElemento,
        categoriaId,
        ...campos
      } = validado;
      const payload = {
        ...campos,
        categoriaAccesorioId:
          tipoElemento === "ACCESORIO" ? categoriaId : null,
        categoriaComponenteId:
          tipoElemento === "COMPONENTE" ? categoriaId : null,
      };

      if (editando) {
        await posicionMontajeDisenoService.editar(
          diseno.id,
          editando.id,
          payload,
        );
        setStatusMessage(M.updated);
      } else {
        await posicionMontajeDisenoService.crear(diseno.id, payload);
        setStatusMessage(M.created);
      }

      reloadPosiciones();
      setModoFormulario(false);
      setEditando(null);
    } catch (error) {
      setFormError(
        error.name === "ValidationError"
          ? error.message
          : getErrorMessage(error, M.saveError),
      );
    } finally {
      setSaving(false);
    }
  };

  const cambiarEstado = async (posicion) => {
    setFormError("");
    setStatusMessage("");
    setSaving(true);
    try {
      if (posicion.activo) {
        await posicionMontajeDisenoService.desactivar(diseno.id, posicion.id);
        setStatusMessage(M.deactivated);
      } else {
        await posicionMontajeDisenoService.editar(diseno.id, posicion.id, {
          nombre: posicion.nombre,
          slotSvgId: posicion.slotSvgId,
          categoriaAccesorioId: posicion.categoriaAccesorioId ?? null,
          categoriaComponenteId: posicion.categoriaComponenteId ?? null,
          anchoMaxCm: posicion.anchoMaxCm ?? null,
          altoMaxCm: posicion.altoMaxCm ?? null,
          profundidadMaxCm: posicion.profundidadMaxCm ?? null,
          cantidadMax: posicion.cantidadMax,
          activo: true,
        });
        setStatusMessage(M.activated);
      }
      reloadPosiciones();
    } catch (error) {
      setFormError(getErrorMessage(error, M.positionStatusError));
    } finally {
      setSaving(false);
    }
  };

  const campos = F.fields;
  const columns = [
    {
      header: F.columns.name,
      render: (posicion) => <span className="font-medium">{posicion.nombre}</span>,
    },
    {
      header: F.columns.slot,
      render: (posicion) => (
        <code className="text-xs">{posicion.slotSvgId}</code>
      ),
    },
    {
      header: F.columns.category,
      render: (posicion) =>
        categoriaDe(posicion)?.nombre ?? F.unavailableCategory,
    },
    {
      header: F.columns.dimensions,
      render: (posicion) => (
        <span className="whitespace-nowrap text-xs">
          {F.widthShort} {posicion.anchoMaxCm ?? "—"} × {F.heightShort}{" "}
          {posicion.altoMaxCm ?? "—"} × {F.depthShort}{" "}
          {posicion.profundidadMaxCm ?? "—"}
        </span>
      ),
    },
    {
      header: F.columns.quantity,
      key: "cantidadMax",
    },
    {
      header: F.columns.status,
      render: (posicion) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
            posicion.activo
              ? "bg-emerald-50 text-emerald-800"
              : "bg-neutral-100 text-neutral-600"
          }`}
        >
          {posicion.activo ? F.statusActive : F.statusInactive}
        </span>
      ),
    },
    {
      header: F.columns.actions,
      render: (posicion) => (
        <div className="flex gap-3">
          <Button
            variant="linkEdit"
            onClick={() => abrirEdicion(posicion)}
            disabled={saving}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={posicion.activo ? "linkDelete" : "linkEdit"}
            onClick={() => cambiarEstado(posicion)}
            disabled={saving}
          >
            {posicion.activo ? F.deactivate : F.activate}
          </Button>
        </div>
      ),
    },
  ];

  const modalTitle = modoFormulario
    ? editando
      ? F.editTitle
      : F.createTitle
    : F.title(diseno.nombre);

  return (
    <Modal
      title={modalTitle}
      onClose={onClose}
      closeOnBackdrop={false}
      size="lg"
    >
      {formError && <Feedback type="error">{formError}</Feedback>}
      {posicionesError && <Feedback type="error">{posicionesError}</Feedback>}
      {slotsError && <Feedback type="error">{slotsError}</Feedback>}
      {(categoriasAccesoriosError || categoriasComponentesError) && (
        <Feedback type="error">{M.categoryLoadError}</Feedback>
      )}
      {statusMessage && <Feedback type="success">{statusMessage}</Feedback>}

      {modoFormulario ? (
        <form onSubmit={guardar} noValidate className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              id={campos.nombre.name}
              value={valores.nombre}
              onChange={handleChange}
              {...campos.nombre}
            />
            <TextField
              id={campos.slotSvgId.name}
              value={valores.slotSvgId}
              onChange={handleChange}
              options={slotsDisponibles.map((slot) => ({
                value: slot,
                label: slot,
              }))}
              disabled={slotsLoading || slotsDisponibles.length === 0}
              {...campos.slotSvgId}
            />
            <TextField
              id={campos.tipoElemento.name}
              value={valores.tipoElemento}
              onChange={handleChange}
              options={campos.tipoElemento.options}
              {...campos.tipoElemento}
            />
            <TextField
              id={campos.categoriaId.name}
              value={valores.categoriaId}
              onChange={handleChange}
              options={categorias.map((categoria) => ({
                value: categoria.id,
                label: categoria.nombre,
              }))}
              disabled={categorias.length === 0}
              {...campos.categoriaId}
            />
            <TextField
              id={campos.anchoMaxCm.name}
              value={valores.anchoMaxCm}
              onChange={handleChange}
              {...campos.anchoMaxCm}
            />
            <TextField
              id={campos.altoMaxCm.name}
              value={valores.altoMaxCm}
              onChange={handleChange}
              {...campos.altoMaxCm}
            />
            <TextField
              id={campos.profundidadMaxCm.name}
              value={valores.profundidadMaxCm}
              onChange={handleChange}
              {...campos.profundidadMaxCm}
            />
            <TextField
              id={campos.cantidadMax.name}
              value={valores.cantidadMax}
              onChange={handleChange}
              {...campos.cantidadMax}
            />
            <TextField
              id={campos.activo.name}
              value={valores.activo}
              onChange={handleChange}
              options={campos.activo.options}
              {...campos.activo}
            />
          </div>

          <p className="text-xs text-neutral-500">{F.slotsHelp}</p>
          {editando && !slots.includes(editando.slotSvgId) && (
            <p className="text-sm text-amber-700">{F.slotUnavailable}</p>
          )}
          {slotsData && slotsDisponibles.length === 0 && (
            <p className="text-sm text-amber-700">{F.noSlots}</p>
          )}

          <div className="flex justify-end gap-3">
            <Button
              variant="secondary"
              onClick={cancelarFormulario}
              disabled={saving}
            >
              {MESSAGES.actions.cancel}
            </Button>
            <Button
              type="submit"
              variant="compact"
              disabled={
                saving ||
                slotsLoading ||
                slotsDisponibles.length === 0 ||
                categorias.length === 0
              }
            >
              {saving ? MESSAGES.actions.saving : F.saveButton}
            </Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm text-neutral-700">
              <input
                type="checkbox"
                checked={mostrarInactivas}
                onChange={(event) => setMostrarInactivas(event.target.checked)}
              />
              {F.showInactive}
            </label>
            <Button
              variant="compact"
              onClick={abrirCrear}
              disabled={slotsLoading || slotsDisponibles.length === 0}
            >
              {F.createButton}
            </Button>
          </div>

          {slotsData && slotsDisponibles.length === 0 && (
            <p className="text-sm text-amber-700">{F.noSlots}</p>
          )}
          <DataTable
            columns={columns}
            rows={posicionesVisibles}
            empty={
              posicionesLoading
                ? MESSAGES.loading
                : mostrarInactivas || posiciones.length === 0
                  ? F.noLocations
                  : F.noActiveLocations
            }
          />
        </div>
      )}
    </Modal>
  );
};

export default UbicacionesDisenoModal;
