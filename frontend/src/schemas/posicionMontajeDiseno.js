import * as yup from "yup";
import {
  POSICION_MONTAJE_LABELS as L,
  POSICION_MONTAJE_MESSAGES as M,
} from "../constants/DISENOS";

const dimensionOpcional = (label) =>
  yup
    .number()
    .transform((value, original) =>
      original === "" || original == null ? null : value,
    )
    .nullable()
    .min(0, M.dimensionMin(label))
    .max(99999.9, M.dimensionMax(label))
    .test(
      "maximo-un-decimal",
      M.dimensionPrecision(label),
      (value) => value == null || Math.abs(value * 10 - Math.round(value * 10)) < 1e-8,
    );

export const posicionMontajeDisenoSchema = yup.object({
  nombre: yup.string().trim().required(M.nameRequired).max(100, M.nameMax),
  slotSvgId: yup.string().required(M.slotRequired).max(100, M.slotMax),
  tipoElemento: yup
    .string()
    .oneOf(["ACCESORIO", "COMPONENTE"], M.elementTypeRequired)
    .required(M.elementTypeRequired),
  categoriaId: yup.string().required(M.categoryRequired),
  anchoMaxCm: dimensionOpcional(L.width),
  altoMaxCm: dimensionOpcional(L.height),
  profundidadMaxCm: dimensionOpcional(L.depth),
  cantidadMax: yup
    .number()
    .transform((value, original) =>
      original === "" || original == null ? undefined : value,
    )
    .typeError(M.quantityType)
    .integer(M.quantityInteger)
    .min(1, M.quantityMin)
    .required(M.quantityRequired),
  activo: yup
    .boolean()
    .transform((value, original) => original === true || original === "true")
    .required(M.statusRequired),
});
