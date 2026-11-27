import { useEffect, useRef, useState } from "react";
import Button from "../../components/Button/Button";
import Feedback from "../../components/Feedback/Feedback";
import { listarCatalogoPantone } from "../../services/colorService";
import {
  parsePantoneVisualCatalog,
  searchPantoneReferences,
} from "../../utils/pantoneVisualCatalog";

const INITIAL_VISIBLE_COUNT = 60;
const formatCount = (count) => count.toLocaleString("es-AR");

// HEX y etiquetas viven solo en memoria de este componente: al seleccionar,
// el padre recibe la referencia y toma únicamente codigoPantone y nombre.
const PantoneExplorerModal = ({ open, onClose, onSelect }) => {
  const [references, setReferences] = useState([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const catalogRequest = useRef(null);
  const catalogLoaded = useRef(false);

  useEffect(() => {
    if (!open || catalogLoaded.current) return undefined;

    let active = true;
    setLoading(true);
    setError("");

    if (!catalogRequest.current) {
      catalogRequest.current = listarCatalogoPantone()
        .then((catalog) => parsePantoneVisualCatalog(catalog))
        .catch((requestError) => {
          catalogRequest.current = null;
          throw requestError;
        });
    }

    catalogRequest.current
      .then((catalog) => {
        if (!active) return;
        catalogLoaded.current = true;
        setReferences(catalog);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(
          requestError instanceof Error
            ? requestError.message
            : "No se pudo cargar el catálogo Pantone.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleQueryChange = (event) => {
    setQuery(event.target.value);
  };

  const hasQuery = query.trim().length > 0;
  const results = hasQuery ? searchPantoneReferences(references, query) : references;
  const visible = hasQuery
    ? results
    : results.slice(0, INITIAL_VISIBLE_COUNT);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pantone-explorer-title"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col gap-4 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="pantone-explorer-title"
              className="text-lg font-semibold text-neutral-900"
            >
              Explorador visual Pantone
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Buscá referencias visuales aproximadas. Las muestras no certifican
              equivalencia ni disponibilidad para producción.
            </p>
          </div>
          <Button variant="compact" onClick={onClose}>
            Cerrar
          </Button>
        </div>

        {loading && (
          <p className="text-sm text-neutral-500" role="status">
            Cargando catálogo Pantone…
          </p>
        )}
        {error && <Feedback type="error">{error}</Feedback>}

        {references.length > 0 && (
          <>
            <label className="block text-sm font-medium text-neutral-700">
              Buscar por código, nombre o color
              <input
                type="search"
                value={query}
                onChange={handleQueryChange}
                placeholder="Ej.: 185, rojo, azul oscuro, pastel"
                className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-normal text-neutral-900 outline-none focus:border-neutral-500"
              />
            </label>

            {hasQuery && results.length === 0 ? (
              <p className="text-sm text-neutral-500" role="status">
                No se encontraron referencias para esta búsqueda.
              </p>
            ) : (
              <>
                <p className="text-xs text-neutral-500" role="status">
                  {hasQuery
                    ? `${formatCount(results.length)} ${
                        results.length === 1 ? "resultado" : "resultados"
                      }`
                    : `${formatCount(references.length)} referencias`}
                  {` · Mostrando ${formatCount(visible.length)}`}
                </p>
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {visible.map((reference) => (
                    <li
                      key={reference.codigoPantone}
                      className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3"
                    >
                      <span
                        className="h-12 w-12 shrink-0 rounded-md border border-black/10"
                        style={{ backgroundColor: reference.hex }}
                        aria-label={`Muestra visual aproximada ${reference.hex}`}
                        role="img"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-neutral-900">
                          {reference.codigoPantone}
                        </p>
                        <p className="truncate text-xs text-neutral-600">
                          {reference.nombre || "Nombre no proporcionado"}
                        </p>
                        <p className="text-xs text-neutral-500">
                          {reference.hex}
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelect(reference)}
                          className="mt-1 cursor-pointer text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                        >
                          Usar referencia
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default PantoneExplorerModal;