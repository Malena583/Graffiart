import { COLOR_PANTONE_PATTERN } from "../constants/COLORES";

export const PANTONE_CATALOG_COLLECTION =
  "Pantone Formula Guide Solid Coated (C)";

const HEX_PATTERN = /^#[0-9a-f]{6}$/i;

// Minúsculas y sin tildes: "Marrón" y "marron" se tratan igual.
export const normalizeSearchText = (value) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();

export const parsePantoneVisualCatalog = (catalog) => {
  if (!catalog || typeof catalog !== "object" || Array.isArray(catalog)) {
    throw new Error("El JSON debe contener un objeto de catálogo.");
  }

  if (catalog.coleccion !== PANTONE_CATALOG_COLLECTION) {
    throw new Error(
      `La colección declarada debe ser «${PANTONE_CATALOG_COLLECTION}».`,
    );
  }

  if (!Array.isArray(catalog.referencias) || catalog.referencias.length === 0) {
    throw new Error("El catálogo debe incluir referencias en una lista no vacía.");
  }

  const codigos = new Set();
  return catalog.referencias.map((referencia, index) => {
    const fila = index + 1;
    if (
      !referencia ||
      typeof referencia !== "object" ||
      Array.isArray(referencia)
    ) {
      throw new Error(`La referencia ${fila} no tiene un formato válido.`);
    }

    const { codigoPantone, nombre, hex, etiquetasBusqueda } = referencia;
    if (
      typeof codigoPantone !== "string" ||
      !COLOR_PANTONE_PATTERN.test(codigoPantone)
    ) {
      throw new Error(
        `La referencia ${fila} debe incluir codigoPantone en el formato admitido, sin transformaciones automáticas.`,
      );
    }
    if (nombre != null && typeof nombre !== "string") {
      throw new Error(`El nombre de la referencia ${fila} no es válido.`);
    }
    if (typeof hex !== "string" || !HEX_PATTERN.test(hex)) {
      throw new Error(
        `La referencia ${fila} debe incluir una muestra hex en formato #RRGGBB.`,
      );
    }
    // Opcional: si falta, la referencia sigue siendo válida (solo se busca por código/nombre).
    if (
      etiquetasBusqueda != null &&
      (!Array.isArray(etiquetasBusqueda) ||
        etiquetasBusqueda.some((tag) => typeof tag !== "string"))
    ) {
      throw new Error(
        `Las etiquetas de búsqueda de la referencia ${fila} deben ser una lista de textos.`,
      );
    }
    if (codigos.has(codigoPantone)) {
      throw new Error(`El código ${codigoPantone} está repetido en el catálogo.`);
    }

    codigos.add(codigoPantone);
    return {
      codigoPantone,
      nombre: typeof nombre === "string" ? nombre.trim() : "",
      hex, // solo visual: nunca se guarda ni se envía al backend
      etiquetasBusqueda: (etiquetasBusqueda ?? []).map((tag) => tag.trim()),
    };
  });
};

export const cargarReferenciasPantoneVisuales = async () => {
  const { default: catalogoPantone } = await import(
    "../../../backend/src/data/graffiart-pantone-solid-coated.json"
  );
  return parsePantoneVisualCatalog(catalogoPantone);
};

// Sin consulta devuelve []: la galería no muestra nada hasta que se busca.
// Reglas (todas las palabras de la consulta deben cumplirse):
// - Un número ("185") o número + C ("185c") coincide solo con ese código exacto,
//   nunca con fragmentos: "185" no devuelve "7185 C".
// - Una "c" suelta junto a un número ("185 c") se ignora.
// - El resto de las palabras coincide con el inicio de una palabra del nombre o
//   de las etiquetas ("ros" encuentra "rosa"), sin buscar dentro del código.
export const searchPantoneReferences = (references, query) => {
  const terms = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const hasNumber = terms.some((term) => /^\d+c?$/.test(term));
  const activeTerms = hasNumber ? terms.filter((term) => term !== "c") : terms;

  return references.filter((reference) => {
    const codeNumber = normalizeSearchText(reference.codigoPantone)
      .replace(/\s*c$/, "");
    const words = normalizeSearchText(
      [reference.nombre, ...(reference.etiquetasBusqueda ?? [])].join(" "),
    )
      .split(/[^\p{L}\p{N}]+/u)
      .filter(Boolean);

    return activeTerms.every((term) => {
      const codeTerm = /^(\d+)c?$/.exec(term);
      if (codeTerm) return codeNumber === codeTerm[1];
      return words.some((word) => word.startsWith(term));
    });
  });
};
