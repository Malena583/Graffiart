import { useState } from "react";
import Button from "../../components/Button/Button";
import Feedback from "../../components/Feedback/Feedback";
import Modal from "../../components/Modal/Modal";
import TextField from "../../components/TextField/TextField";
import { MESSAGES } from "../../constants/MESSAGES";
import { TECNICO_FORM } from "../../constants/TECNICOS";

// Ventana con el formulario para registrar o editar un técnico.
// Props:
//   editing: true si se está editando un técnico existente
//   values: valores actuales de los campos
//   onChange: se ejecuta cuando el usuario escribe algo
//   onSubmit: se ejecuta al guardar
//   onCancel: cierra la ventana sin guardar
//   saving: true mientras se guarda (desactiva los botones)
//   error: mensaje de error a mostrar dentro de la ventana
const TecnicoFormModal = ({
  editing,
  values,
  onChange,
  onSubmit,
  onCancel,
  saving,
  error,
}) => {
  const F = TECNICO_FORM.fields;
  const [showPassword, setShowPassword] = useState(false);

  return (
    <Modal
      title={editing ? TECNICO_FORM.editTitle : TECNICO_FORM.createTitle}
      onClose={onCancel}
      closeOnBackdrop={false}
      size="lg"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        {!editing && (
          <p className="text-sm text-neutral-500">{TECNICO_FORM.roleNote}</p>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            id={F.nombre.name}
            value={values.nombre ?? ""}
            onChange={onChange}
            autoFocus
            {...F.nombre}
          />
          <TextField
            id={F.apellido.name}
            value={values.apellido ?? ""}
            onChange={onChange}
            {...F.apellido}
          />
          <TextField
            id={F.email.name}
            value={values.email ?? ""}
            onChange={onChange}
            autoComplete="off"
            {...F.email}
          />
          <TextField
            id={F.telefono.name}
            value={values.telefono ?? ""}
            onChange={onChange}
            {...F.telefono}
          />

          <div className="sm:col-span-2">
            <TextField
              id={F.password.name}
              name={F.password.name}
              label={editing ? F.password.editLabel : F.password.createLabel}
              placeholder={
                editing ? F.password.editPlaceholder : F.password.createPlaceholder
              }
              type={showPassword ? "text" : "password"}
              value={values.password ?? ""}
              onChange={onChange}
              autoComplete="new-password"
              inputAction={
                <Button
                  variant="passwordToggle"
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword
                      ? TECNICO_FORM.hidePassword
                      : TECNICO_FORM.showPassword
                  }
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </Button>
              }
            />
            {editing && (
              <p className="mt-1 text-xs text-neutral-500">
                {TECNICO_FORM.passwordKeepNote}
              </p>
            )}
          </div>
        </div>

        {error && <Feedback type="error">{error}</Feedback>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            {MESSAGES.actions.cancel}
          </Button>
          <Button type="submit" variant="compact" disabled={saving}>
            {saving
              ? MESSAGES.actions.saving
              : editing
                ? MESSAGES.actions.saveChanges
                : TECNICO_FORM.createLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default TecnicoFormModal;