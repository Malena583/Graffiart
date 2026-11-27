import { useState } from "react";
import { useLocation } from "react-router";
import { COLOR_PANTONE_PATTERN } from "../constants/COLORES";

const LEGACY_COLOR_FIELDS = new Set(["color", "colorHex", "codigoHex", "hex"]);
const COLOR_FIELDS = new Set([
  ...LEGACY_COLOR_FIELDS,
  "colorId",
  "colorNombre",
  "codigoPantone",
]);
export const PANTONE_COLOR_UPDATE_REQUIRED = "__pantoneColorUpdateRequired";

const parsearConfiguracion = (configuracion) => {
  if (typeof configuracion !== "string") return configuracion;
  try {
    return JSON.parse(configuracion);
  } catch {
    return {};
  }
};

const tieneValor = (value) => value !== undefined && value !== null && value !== "";

export const hasLegacyColorReference = (configuracion) =>
  Boolean(
    configuracion &&
      [...LEGACY_COLOR_FIELDS].some((campo) =>
        tieneValor(configuracion[campo]),
      ),
  );

export const hasPantoneColorAssociation = (configuracion) =>
  typeof configuracion?.colorId === "string" &&
  Boolean(configuracion.colorId.trim()) &&
  typeof configuracion.codigoPantone === "string" &&
  COLOR_PANTONE_PATTERN.test(configuracion.codigoPantone);

export const hasColorReference = (configuracion) =>
  hasLegacyColorReference(configuracion) ||
  Boolean(
    tieneValor(configuracion?.colorId) ||
      tieneValor(configuracion?.colorNombre) ||
      tieneValor(configuracion?.codigoPantone),
  );

export const removeLegacyColorReferences = (configuracion) =>
  Object.fromEntries(
    Object.entries(configuracion || {}).filter(
      ([campo]) =>
        !LEGACY_COLOR_FIELDS.has(campo) &&
        campo !== PANTONE_COLOR_UPDATE_REQUIRED,
    ),
  );

const normalizarConfiguracion = (configuracion) => {
  const parsed = parsearConfiguracion(configuracion);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const normalizada = removeLegacyColorReferences(parsed);
  const tieneReferenciasAntiguas = hasLegacyColorReference(parsed);

  if (typeof parsed.colorId === "string" && parsed.colorId.trim()) {
    normalizada.colorId = parsed.colorId.trim();
  } else {
    delete normalizada.colorId;
  }

  if (
    tieneReferenciasAntiguas &&
    !hasPantoneColorAssociation(normalizada)
  ) {
    for (const campo of ["colorId", "colorNombre", "codigoPantone"]) {
      delete normalizada[campo];
    }
    normalizada[PANTONE_COLOR_UPDATE_REQUIRED] = true;
  }

  return normalizada;
};

const useConfigurador = () => {
  const location = useLocation();
  const [seleccion, setSeleccion] = useState(
    () => normalizarConfiguracion(location.state?.configuracion),
  );

  const seleccionar = (categoriaId, opcionId, esMultiple) => {
    setSeleccion((prev) => {
      if (!esMultiple) {
        if (categoriaId === "color") {
          const sinColor = Object.fromEntries(
            Object.entries(prev).filter(
              ([campo]) => !COLOR_FIELDS.has(campo) &&
                campo !== PANTONE_COLOR_UPDATE_REQUIRED,
            ),
          );
          return opcionId == null || opcionId === ""
            ? sinColor
            : { ...sinColor, colorId: opcionId };
        }
        return { ...prev, [categoriaId]: opcionId };
      }

      const actuales = Array.isArray(prev[categoriaId])
        ? prev[categoriaId]
        : prev[categoriaId]
          ? [prev[categoriaId]]
          : [];
      const yaEstaba = actuales.includes(opcionId);
      const nuevos = yaEstaba
        ? actuales.filter((id) => id !== opcionId)
        : [...actuales, opcionId];

      return { ...prev, [categoriaId]: nuevos };
    });
  };

  const cargarDiseno = (configuracion) =>
    setSeleccion(normalizarConfiguracion(configuracion));

  return { seleccion, seleccionar, cargarDiseno };
};

export default useConfigurador;
