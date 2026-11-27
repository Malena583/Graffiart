import * as yup from "yup";
import { FIELD_LABELS as L, VALIDATION as V } from "../constants/VALIDATION";
import { MEDIDAS_DIMENSIONES_FORM as D } from "../constants/FORMS";
import { categoriaSchema } from "./entities";

const text = (label) => yup.string().trim().required(V.required(label));
const MAX_STOCK = 2147483647;
const MAX_PRICE = 99999999.99;

const dimensionCm = (fieldName) =>
  yup
    .number()
    .transform((value, original) =>
      typeof original === "string" && original.trim() === "" ? null : value,
    )
    .nullable()
    .notRequired()
    .typeError(V.number(D.validationLabels[fieldName]))
    .min(0, V.nonNegative(D.validationLabels[fieldName]))
    .max(D.maxValue, D.errors.max(D.validationLabels[fieldName]))
    .test(
      "one-decimal",
      D.errors.maxDecimals(D.validationLabels[fieldName]),
      (value) =>
        value == null ||
        Math.abs(value * 10 - Math.round(value * 10)) < 1e-8,
    );

const especificacionesSchema = yup
  .mixed()
  .nullable()
  .transform((value, originalValue) => {
    if (typeof originalValue !== "string") return originalValue;
    if (!originalValue.trim()) return null;

    try {
      return JSON.parse(originalValue);
    } catch {
      return originalValue;
    }
  })
  .test(
    "especificaciones-json-object",
    "Las especificaciones deben ser JSON válido con forma de objeto, o dejarse vacías.",
    (value) =>
      value === null ||
      (typeof value === "object" && !Array.isArray(value)),
  )
  .default(null);

export const componentePCSchema = yup.object({
  nombre: text(L.name).max(
    150,
    "El nombre no puede superar los 150 caracteres.",
  ),
  categoriaId: text(L.category).max(191),
  marca: yup.string().trim().max(150).default(""),
  modelo: yup.string().trim().max(150).default(""),
  especificaciones: especificacionesSchema,
  costoUnitario: yup
    .number()
    .transform((value, original) => (original === "" ? undefined : value))
    .typeError(V.number(L.unitCost))
    .min(0, V.nonNegative(L.unitCost))
    .max(MAX_PRICE)
    .required(V.required(L.unitCost)),
  precioVenta: yup
    .number()
    .transform((value, original) => (original === "" ? undefined : value))
    .typeError(V.number("El precio de venta"))
    .min(0, V.nonNegative("El precio de venta"))
    .max(MAX_PRICE)
    .required(V.required("El precio de venta")),
  stockActual: yup
    .number()
    .transform((value, original) => (original === "" ? 0 : value))
    .typeError(V.number(L.currentStock))
    .integer(V.integer(L.currentStock))
    .min(0, V.nonNegative(L.currentStock))
    .max(MAX_STOCK)
    .default(0),
  stockMinimo: yup
    .number()
    .transform((value, original) => (original === "" ? undefined : value))
    .typeError(V.number(L.minStock))
    .integer(V.integer(L.minStock))
    .min(0, V.nonNegative(L.minStock))
    .max(MAX_STOCK)
    .required(V.required(L.minStock)),
  anchoCm: dimensionCm("anchoCm"),
  altoCm: dimensionCm("altoCm"),
  profundidadCm: dimensionCm("profundidadCm"),
  descripcion: yup.string().trim().max(2000).default(""),
});

export const categoriaComponenteSchema = categoriaSchema.shape({
  nombre: text(L.name).max(
    100,
    "El nombre de la categoría no puede superar los 100 caracteres.",
  ),
  descripcion: yup.string().trim().max(2000).default(""),
});
