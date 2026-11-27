import { useMemo, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Feedback from "../../components/Feedback/Feedback";
import Modal from "../../components/Modal/Modal";
import TextField from "../../components/TextField/TextField";
import {
  DISENO_FORM,
  DISENO_TEMPLATE_HELP as HELP,
} from "../../constants/DISENOS";
import { MESSAGES } from "../../constants/MESSAGES";
import { VISTAS, crearVistaPrevia, leerArchivoSvg } from "../../utils/svgDiseno";

// Ventana con el formulario para crear o editar un diseño de gabinete.
// Props:
//   editing: true si se está editando un diseño existente
//   values: valores actuales de los campos
//   onChange: se ejecuta cuando el usuario escribe o elige algo (event.target.name/value)
//   onSubmit: se ejecuta al guardar
//   onCancel: cierra la ventana sin guardar
//   saving: true mientras se guarda (desactiva los botones)
//   error: mensaje de error a mostrar dentro de la ventana
//   tamanos: lista de tamaños disponibles para asignar
//   svgActual: SVG ya guardado del diseño (solo al editar), para la vista previa
const DisenoFormModal = ({
  editing,
  values,
  onChange,
  onSubmit,
  onCancel,
  saving,
  error,
  tamanos,
  svgActual,
}) => {
  const F = DISENO_FORM.fields;
  const inputRef = useRef(null);
  const [fileError, setFileError] = useState("");
  const [reading, setReading] = useState(false);
  const [resaltar, setResaltar] = useState(false);

  const svgMostrado = values.svg || svgActual || "";
  // Al editar, svgNombreArchivo trae el nombre del archivo ya guardado
  const nombreArchivo = values.svgNombreArchivo;

  const vistasPrevias = useMemo(
    () =>
      VISTAS.map((vista) => ({
        ...vista,
        src: crearVistaPrevia(svgMostrado, vista.id, { resaltar }),
      })),
    [svgMostrado, resaltar],
  );

  const handleFile = async (event) => {
    const archivo = event.target.files?.[0];
    event.target.value = "";
    if (!archivo) return;

    setFileError("");
    setReading(true);
    try {
      const texto = await leerArchivoSvg(archivo);
      onChange({ target: { name: "svg", value: texto } });
      onChange({ target: { name: "svgNombreArchivo", value: archivo.name } });
    } catch (readError) {
      setFileError(readError.message);
    } finally {
      setReading(false);
    }
  };

  const toggleTamano = (codigo) => {
    const actuales = values.tamanos ?? [];
    const siguientes = actuales.includes(codigo)
      ? actuales.filter((c) => c !== codigo)
      : [...actuales, codigo];
    onChange({ target: { name: "tamanos", value: siguientes } });
  };

  return (
    <Modal
      title={editing ? DISENO_FORM.editTitle : DISENO_FORM.createTitle}
      onClose={onCancel}
      closeOnBackdrop={false}
      size="lg"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            id={F.nombre.name}
            value={values.nombre ?? ""}
            onChange={onChange}
            autoFocus
            {...F.nombre}
          />
          <TextField
            id={F.activo.name}
            value={values.activo ?? "true"}
            onChange={onChange}
            {...F.activo}
          />
          <div className="sm:col-span-2">
            <TextField
              id={F.descripcion.name}
              value={values.descripcion ?? ""}
              onChange={onChange}
              {...F.descripcion}
            />
          </div>
        </div>

        <fieldset>
          <legend className="block text-left text-xs font-semibold text-neutral-700">
            {DISENO_FORM.sizesLabel} <span className="text-red-600">*</span>
          </legend>
          {tamanos.length === 0 ? (
            <p className="mt-2 text-sm text-neutral-500">{DISENO_FORM.sizesEmpty}</p>
          ) : (
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {tamanos.map((tamano) => {
                const seleccionado = (values.tamanos ?? []).includes(tamano.codigo);
                // Un tamaño inactivo solo se puede conservar, no agregar
                const bloqueado = !tamano.activo && !seleccionado;
                return (
                  <label
                    key={tamano.codigo}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                      bloqueado
                        ? "border-neutral-200 bg-neutral-50 text-neutral-400"
                        : "cursor-pointer border-neutral-300 text-neutral-800 hover:bg-neutral-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={seleccionado}
                      disabled={bloqueado}
                      onChange={() => toggleTamano(tamano.codigo)}
                    />
                    <span>
                      {tamano.nombre}{" "}
                      <span className="text-xs text-neutral-500">
                        ({tamano.codigo}
                        {!tamano.activo && `, ${DISENO_FORM.sizeInactive}`})
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </fieldset>

        <div>
          <span className="block text-left text-xs font-semibold text-neutral-700">
            {DISENO_FORM.svgLabel} <span className="text-red-600">*</span>
          </span>
          <input
            ref={inputRef}
            type="file"
            accept=".svg,image/svg+xml"
            onChange={handleFile}
            className="sr-only"
            aria-label={DISENO_FORM.svgLabel}
          />
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={reading || saving}
              className="cursor-pointer rounded-lg border border-dashed border-neutral-400 px-4 py-2 text-sm font-semibold text-neutral-700 hover:bg-neutral-50 disabled:opacity-50"
            >
              {reading
                ? "Leyendo..."
                : svgMostrado
                  ? DISENO_FORM.svgReplace
                  : DISENO_FORM.svgSelect}
            </button>
            {nombreArchivo && (
              <span className="text-sm text-neutral-600">
                {values.svg ? nombreArchivo : `${DISENO_FORM.svgCurrent}: ${nombreArchivo}`}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-neutral-500">
            {DISENO_FORM.svgHint}
            {editing && ` ${DISENO_FORM.svgKeep}`}
          </p>
          {fileError && (
            <p className="mt-1 text-sm text-red-700" role="alert">
              {fileError}
            </p>
          )}
        </div>

        <details className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
          <summary className="cursor-pointer font-semibold">{HELP.title}</summary>
          <p className="mt-2">{HELP.intro}</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {HELP.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-2 text-neutral-500">{HELP.footer}</p>
        </details>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="block text-left text-xs font-semibold text-neutral-700">
              {DISENO_FORM.previewTitle}
            </span>
            {svgMostrado && (
              <label className="flex cursor-pointer items-center gap-2 text-xs text-neutral-600">
                <input
                  type="checkbox"
                  checked={resaltar}
                  onChange={(event) => setResaltar(event.target.checked)}
                />
                {DISENO_FORM.previewHighlight}
              </label>
            )}
          </div>

          {svgMostrado ? (
            <div className="mt-2 grid grid-cols-2 gap-3">
              {vistasPrevias.map((vista) => (
                <figure
                  key={vista.id}
                  className="rounded-lg border border-neutral-200 bg-white p-2"
                >
                  {vista.src ? (
                    <img
                      src={vista.src}
                      alt={`Vista ${vista.label.toLowerCase()} del diseño`}
                      className="h-36 w-full object-contain"
                    />
                  ) : (
                    <div className="flex h-36 items-center justify-center text-xs text-neutral-400">
                      {DISENO_FORM.previewFailed}
                    </div>
                  )}
                  <figcaption className="mt-1 text-center text-xs font-semibold text-neutral-600">
                    {vista.label}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <p className="mt-2 rounded-lg border border-dashed border-neutral-300 p-4 text-center text-sm text-neutral-400">
              {DISENO_FORM.previewEmpty}
            </p>
          )}
        </div>

        {error && <Feedback type="error">{error}</Feedback>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            {MESSAGES.actions.cancel}
          </Button>
          <Button type="submit" variant="compact" disabled={saving || reading}>
            {saving
              ? MESSAGES.actions.saving
              : editing
                ? MESSAGES.actions.saveChanges
                : DISENO_FORM.createLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default DisenoFormModal;