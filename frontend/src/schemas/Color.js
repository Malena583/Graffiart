
import * as yup from "yup";
import {
  COLOR_PANTONE_PATTERN,
  COLOR_LABELS as L,
  COLOR_MESSAGES,
} from "../constants/COLORES";
import { VALIDATION as V } from "../constants/VALIDATION";
 
const MAX_NOMBRE = 50;
 
export const colorSchema = yup.object({
  nombre: yup
    .string()
    .trim()
    .required(V.required(L.name))
    .max(MAX_NOMBRE, `${L.name} no puede superar los ${MAX_NOMBRE} caracteres.`),
  codigoPantone: yup
    .string()
    .transform((value) =>
      typeof value === "string"
        ? value.trim().toUpperCase().replace(/\s+/g, " ")
        : value,
    )
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .when("activo", {
      is: true,
      then: (schema) =>
        schema
          .required(V.required(L.pantone))
          .matches(COLOR_PANTONE_PATTERN, COLOR_MESSAGES.pantoneFormatError),
      otherwise: (schema) =>
        schema.test(
          "pantone-solid-coated-format",
          COLOR_MESSAGES.pantoneFormatError,
          (value) => !value || COLOR_PANTONE_PATTERN.test(value),
        ),
    }),
  activo: yup
    .boolean()
    .transform((value, original) => original === true || original === "true"),
});