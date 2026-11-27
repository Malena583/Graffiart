import Button from "../../components/Button/Button";
import Feedback from "../../components/Feedback/Feedback";
import Modal from "../../components/Modal/Modal";
import TextField from "../../components/TextField/TextField";
import { COLOR_FORM } from "../../constants/COLORES";
import { MESSAGES } from "../../constants/MESSAGES";

// Ventana con el formulario para crear o editar un color.
// Props:
//   editing: true si se está editando un color existente
//   values: valores actuales de los campos
//   onChange: se ejecuta cuando el usuario escribe o elige algo
//   onSubmit: se ejecuta al guardar
//   onCancel: cierra la ventana sin guardar
//   saving: true mientras se guarda (desactiva los botones)
//   error: mensaje de error a mostrar dentro de la ventana
const ColorFormModal = ({
  editing,
  values,
  onChange,
  onSubmit,
  onCancel,
  saving,
  error,
}) => {
  const F = COLOR_FORM.fields;

  return (
    <Modal
      title={editing ? COLOR_FORM.editTitle : COLOR_FORM.createTitle}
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

          <div>
            <TextField
              id={F.codigoPantone.name}
              value={values.codigoPantone ?? ""}
              onChange={onChange}
              {...F.codigoPantone}
            />
            <p className="mt-1 text-xs text-neutral-500">
              Solo se admite el formato numérico terminado en C.
            </p>
          </div>

          <div className="sm:col-span-2">
            <TextField
              id={F.activo.name}
              value={values.activo ?? "true"}
              onChange={onChange}
              {...F.activo}
            />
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
                : COLOR_FORM.createLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ColorFormModal;