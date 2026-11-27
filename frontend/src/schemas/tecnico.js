import * as yup from "yup";
import { LOGIN } from "../constants/LOGIN";
import {
  TECNICO_LABELS as L,
  TECNICO_MAX_PASSWORD_BYTES,
  TECNICO_MAX_TEXT,
  TECNICO_MESSAGES as M,
  TECNICO_MIN_PASSWORD,
} from "../constants/TECNICOS";
import { VALIDATION as V } from "../constants/VALIDATION";

const texto = (label) =>
  yup
    .string()
    .trim()
    .required(V.required(label))
    .max(
      TECNICO_MAX_TEXT,
      `${label} no puede superar los ${TECNICO_MAX_TEXT} caracteres.`,
    );

export const tecnicoSchema = yup.object({
  nombre: texto(L.name),
  apellido: texto(L.surname),
  email: yup
    .string()
    .transform((value) =>
      typeof value === "string" ? value.trim().toLowerCase() : value,
    )
    .required(V.required(L.email))
    .max(
      TECNICO_MAX_TEXT,
      `${L.email} no puede superar los ${TECNICO_MAX_TEXT} caracteres.`,
    )
    .email(LOGIN.ERRORS.email),
  telefono: yup
    .string()
    .trim()
    .max(
      TECNICO_MAX_TEXT,
      `${L.phone} no puede superar los ${TECNICO_MAX_TEXT} caracteres.`,
    ),
  // Obligatoria al crear. Al editar es opcional: vacía = se conserva la actual.
  password: yup.string().test("password-valida", function (value) {
    const clave = value ?? "";
    if (!clave) {
      return this.parent.editando === "true"
        ? true
        : this.createError({ message: M.passwordRequired });
    }
    if (clave.length < TECNICO_MIN_PASSWORD) {
      return this.createError({ message: LOGIN.ERRORS.passwordMin });
    }
    if (new TextEncoder().encode(clave).length > TECNICO_MAX_PASSWORD_BYTES) {
      return this.createError({ message: M.passwordMax });
    }
    return true;
  }),
  editando: yup.string(),
});