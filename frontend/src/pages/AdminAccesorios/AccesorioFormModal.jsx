import { Link } from "react-router";
import Button from "../../components/Button/Button";
import Feedback from "../../components/Feedback/Feedback";
import Modal from "../../components/Modal/Modal";
import TextField from "../../components/TextField/TextField";
import {
  ACCESORIO_FORM,
  ACCESORIO_MESSAGES as M,
} from "../../constants/ACCESORIOS";
import { MESSAGES } from "../../constants/MESSAGES";
import { ROUTES } from "../../constants/ROUTES";

// Ventana con el formulario para crear o editar un accesorio.
// Props:
//   editing: true si se está editando un accesorio existente
//   values: valores actuales de los campos
//   onChange: se ejecuta cuando el usuario escribe o elige algo
//   onSubmit: se ejecuta al guardar
//   onCancel: cierra la ventana sin guardar
//   saving: true mientras se guarda (desactiva los botones)
//   error: mensaje de error a mostrar dentro de la ventana
//   stock: stock del inventario del accesorio editado (solo lectura)
const AccesorioFormModal = ({
  editing,
  values,
  onChange,
  onSubmit,
  onCancel,
  saving,
  error,
  stock,
  categories = [],
  categoriesLoading = false,
}) => {
  const activeCategories = categories.filter((category) => category.activo);
  const selectedCategoryIsActive = activeCategories.some(
    (category) => category.id === values.categoriaId,
  );
  const categoryOptions = categories
    .filter(
      (category) => category.activo || category.id === values.categoriaId,
    )
    .map((category) => ({
      value: category.id,
      label: category.activo
        ? category.nombre
        : `${category.nombre} (${M.inactiveCategory})`,
    }));

  return (
    <Modal
      title={editing ? ACCESORIO_FORM.editTitle : ACCESORIO_FORM.createTitle}
      onClose={onCancel}
      closeOnBackdrop={false}
      size="lg"
    >
      <form onSubmit={onSubmit} noValidate className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ACCESORIO_FORM.fields
            .filter(({ name }) => !editing || name !== "stockActual")
            .map(({ half, ...field }, index) => (
              <div
                key={field.name}
                className={half ? "" : "sm:col-span-2"}
              >
                <TextField
                  id={field.name}
                  value={values[field.name] ?? ""}
                  onChange={onChange}
                  autoFocus={index === 0}
                  {...field}
                  {...(field.name === "categoriaId"
                    ? {
                        options: categoryOptions,
                        disabled:
                          categoriesLoading || activeCategories.length === 0,
                      }
                    : {})}
                />
              </div>
            ))}
        </div>

        <fieldset className="space-y-3 rounded-lg border border-neutral-200 p-3">
          <legend className="px-1 text-sm font-semibold text-neutral-800">
            {ACCESORIO_FORM.dimensions.title}
          </legend>
          <p id="accessory-dimensions-help" className="text-xs text-neutral-500">
            {ACCESORIO_FORM.dimensions.help}
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {ACCESORIO_FORM.dimensions.fields.map((field) => (
              <TextField
                key={field.name}
                id={field.name}
                value={values[field.name] ?? ""}
                onChange={onChange}
                aria-describedby="accessory-dimensions-help"
                {...field}
              />
            ))}
          </div>
        </fieldset>

        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-sm text-neutral-700">
          {editing && stock && (
            <p className="mb-1">
              <strong>{M.currentStock}:</strong> {stock.stockActual}{" "}
              · <strong>{M.minStock}:</strong> {stock.stockMinimo}
            </p>
          )}
          <p>
            {editing ? M.stockNoteEdit : M.stockNoteCreate}{" "}
            <Link
              to={ROUTES.inventory}
              className="font-semibold underline hover:text-neutral-900"
            >
              {M.inventoryLink}
            </Link>
          </p>
        </div>
        {!categoriesLoading && !selectedCategoryIsActive && (
          <p className="text-sm text-amber-800" role="status">
            {activeCategories.length === 0
              ? M.noActiveCategories
              : M.selectActiveCategory}
          </p>
        )}

        {error && <Feedback type="error">{error}</Feedback>}

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={saving}>
            {MESSAGES.actions.cancel}
          </Button>
          <Button
            type="submit"
            variant="compact"
            disabled={saving || !selectedCategoryIsActive}
          >
            {editing ? MESSAGES.actions.saveChanges : ACCESORIO_FORM.createLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AccesorioFormModal;