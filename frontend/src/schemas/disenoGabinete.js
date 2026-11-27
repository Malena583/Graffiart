import * as yup from "yup";
import { DISENO_LABELS as L } from "../constants/DISENOS";
import { VALIDATION as V } from "../constants/VALIDATION";

const MAX_NOMBRE = 120;
const MAX_DESCRIPCION = 2000;

export const disenoGabineteSchema = yup.object({
  nombre: yup
    .string()
    .trim()
    .required(V.required(L.name))
    .max(MAX_NOMBRE, `${L.name} no puede superar los ${MAX_NOMBRE} caracteres.`),
  descripcion: yup
    .string()
    .trim()
    .max(
      MAX_DESCRIPCION,
      `${L.description} no puede superar los ${MAX_DESCRIPCION} caracteres.`,
    ),
  tamanos: yup
    .array()
    .of(yup.string())
    .min(1, "Seleccioná al menos un tamaño compatible."),
  // Al crear, el SVG es obligatorio. Al editar ya hay uno guardado (tieneSvg),
  // así que solo se envía si el administrador elige un archivo nuevo.
  svg: yup
    .string()
    .test("svg-requerido", "Cargá el archivo SVG del diseño.", function (value) {
      return Boolean(value) || this.parent.tieneSvg === "true";
    }),
  svgNombreArchivo: yup.string(),
  tieneSvg: yup.string(),
  activo: yup
    .boolean()
    .transform((value, original) => original === true || original === "true"),
});