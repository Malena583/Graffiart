import { useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import {
  ACCESORIO_FORM,
  ACCESORIO_MESSAGES as M,
} from "../../constants/ACCESORIOS";
import { CATEGORIA_FORM } from "../../constants/FORMS";
import { MESSAGES } from "../../constants/MESSAGES";
import useCrudResource from "../../hooks/useCrudResource";
import {
  accesorioSchema,
  categoriaAccesorioSchema,
} from "../../schemas/accesorio";
import accesorioService from "../../services/accesorioService";
import categoriaAccesorioService from "../../services/categoriaAccesorioService";
import { getErrorMessage } from "../../utils/errors";
import { formatPrice } from "../../utils/format";
import CategoriaFormModal from "../AdminCategorias/CategoriaFormModal";
import AccesorioFormModal from "./AccesorioFormModal";

const mapError = (error, fallback) =>
  [401, 403].includes(error?.response?.status)
    ? M.authError
    : getErrorMessage(error, fallback);

const toFormValues = (accesorio) => ({
  nombre: accesorio.nombre,
  categoriaId: accesorio.categoriaId,
  costoUnitario: accesorio.costoUnitario ?? "",
  precioVenta: accesorio.precioVenta ?? "",
  stockMinimo: accesorio.stockMinimo ?? 0,
  descripcion: accesorio.descripcion ?? "",
  anchoCm: accesorio.anchoCm ?? "",
  altoCm: accesorio.altoCm ?? "",
  profundidadCm: accesorio.profundidadCm ?? "",
});

const formatDimensions = (accesorio) => {
  const values = [
    accesorio.anchoCm,
    accesorio.altoCm,
    accesorio.profundidadCm,
  ];
  if (values.some((value) => value === null || value === undefined || value === "")) {
    return ACCESORIO_FORM.dimensions.empty;
  }
  return `${values.join(ACCESORIO_FORM.dimensions.separator)}${ACCESORIO_FORM.dimensions.unit}`;
};

const categoryMessages = {
  loadError: M.categoryLoadError,
  saveError: M.categorySaveError,
  created: M.categoryCreated,
  updated: M.categoryUpdated,
};

const AdminAccesorios = () => {
  const crud = useCrudResource({
    key: "accesorios",
    service: accesorioService,
    schema: accesorioSchema,
    initialValues: ACCESORIO_FORM.initialValues,
    toFormValues,
    messages: M,
    mapError,
  });
  const categoriesCrud = useCrudResource({
    key: "categorias-accesorios",
    service: categoriaAccesorioService,
    schema: categoriaAccesorioSchema,
    initialValues: CATEGORIA_FORM.initialValues,
    toFormValues: (categoria) => ({
      nombre: categoria.nombre,
      descripcion: categoria.descripcion ?? "",
    }),
    messages: categoryMessages,
    mapError,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [categoryFormOpen, setCategoryFormOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState("");
  const [notice, setNotice] = useState(null);
  const editingItem = crud.items.find((item) => item.id === crud.editingId);

  const openCreate = () => {
    setNotice(null);
    crud.cancelEdit();
    setFormOpen(true);
  };

  const openEdit = (accesorio) => {
    setNotice(null);
    crud.startEdit(accesorio);
    setFormOpen(true);
  };

  const closeForm = () => {
    if (saving) return;
    crud.cancelEdit();
    setFormOpen(false);
  };

  const handleSubmit = async (event) => {
    setSaving(true);
    const saved = await crud.onSubmit(event);
    setSaving(false);
    if (saved) setFormOpen(false);
  };

  const openCreateCategory = () => {
    setNotice(null);
    categoriesCrud.cancelEdit();
    setCategoryFormOpen(true);
  };

  const openEditCategory = (categoria) => {
    setNotice(null);
    categoriesCrud.startEdit(categoria);
    setCategoryFormOpen(true);
  };

  const closeCategoryForm = () => {
    if (savingCategory) return;
    categoriesCrud.cancelEdit();
    setCategoryFormOpen(false);
  };

  const handleCategorySubmit = async (event) => {
    setSavingCategory(true);
    const saved = await categoriesCrud.onSubmit(event);
    setSavingCategory(false);
    if (saved) {
      setCategoryFormOpen(false);
      crud.reload();
    }
  };

  const handleAccessoryStatus = async (accesorio) => {
    setNotice(null);
    setUpdatingStatus(`accesorio:${accesorio.id}`);
    try {
      await accesorioService.cambiarEstado(accesorio.id, !accesorio.activo);
      setNotice({
        type: "success",
        text: accesorio.activo
          ? M.deactivated(accesorio.nombre)
          : M.activated(accesorio.nombre),
      });
      crud.reload();
    } catch (error) {
      setNotice({ type: "error", text: mapError(error, M.statusError) });
    } finally {
      setUpdatingStatus("");
    }
  };

  const handleCategoryStatus = async (categoria) => {
    setNotice(null);
    setUpdatingStatus(`categoria:${categoria.id}`);
    try {
      await categoriaAccesorioService.cambiarEstado(
        categoria.id,
        !categoria.activo,
      );
      setNotice({
        type: "success",
        text: categoria.activo
          ? M.categoryDeactivated(categoria.nombre)
          : M.categoryActivated(categoria.nombre),
      });
      categoriesCrud.reload();
    } catch (error) {
      setNotice({
        type: "error",
        text: mapError(error, M.categoryStatusError),
      });
    } finally {
      setUpdatingStatus("");
    }
  };

  const accessoryColumns = [
    {
      header: ACCESORIO_FORM.columns.name,
      render: (accesorio) => (
        <div>
          <div className="font-medium text-neutral-900">{accesorio.nombre}</div>
          {accesorio.descripcion && (
            <div className="line-clamp-1 max-w-xs text-xs text-neutral-500">
              {accesorio.descripcion}
            </div>
          )}
        </div>
      ),
    },
    {
      header: ACCESORIO_FORM.columns.category,
      render: (accesorio) => accesorio.categoria?.nombre || "-",
    },
    {
      header: ACCESORIO_FORM.columns.dimensions,
      render: formatDimensions,
    },
    {
      header: ACCESORIO_FORM.columns.cost,
      render: (accesorio) => formatPrice(accesorio.costoUnitario),
    },
    {
      header: ACCESORIO_FORM.columns.price,
      render: (accesorio) => formatPrice(accesorio.precioVenta),
    },
    {
      header: ACCESORIO_FORM.columns.currentStock,
      render: (accesorio) => (
        <span
          className={
            accesorio.stockActual < accesorio.stockMinimo
              ? "font-medium text-red-700"
              : undefined
          }
        >
          {accesorio.stockActual}
        </span>
      ),
    },
    {
      header: ACCESORIO_FORM.columns.minimumStock,
      key: "stockMinimo",
    },
    {
      header: ACCESORIO_FORM.columns.status,
      render: (accesorio) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            accesorio.activo
              ? "bg-green-100 text-green-800"
              : "bg-neutral-200 text-neutral-600"
          }`}
        >
          {accesorio.activo
            ? ACCESORIO_FORM.statusActive
            : ACCESORIO_FORM.statusInactive}
        </span>
      ),
    },
    {
      header: ACCESORIO_FORM.columns.actions,
      render: (accesorio) => (
        <div className="flex flex-wrap gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openEdit(accesorio)}
            aria-label={`${MESSAGES.actions.edit} ${accesorio.nombre}`}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={accesorio.activo ? "linkDelete" : "linkEdit"}
            onClick={() => handleAccessoryStatus(accesorio)}
            disabled={Boolean(updatingStatus)}
          >
            {accesorio.activo
              ? ACCESORIO_FORM.deactivate
              : ACCESORIO_FORM.activate}
          </Button>
        </div>
      ),
    },
  ];

  const categoryColumns = [
    { header: CATEGORIA_FORM.columns.name, key: "nombre" },
    {
      header: CATEGORIA_FORM.columns.description,
      render: (categoria) => (
        <span className="line-clamp-2 max-w-md">
          {categoria.descripcion || "-"}
        </span>
      ),
    },
    {
      header: ACCESORIO_FORM.columns.status,
      render: (categoria) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            categoria.activo
              ? "bg-green-100 text-green-800"
              : "bg-neutral-200 text-neutral-600"
          }`}
        >
          {categoria.activo
            ? ACCESORIO_FORM.statusActive
            : ACCESORIO_FORM.statusInactive}
        </span>
      ),
    },
    {
      header: CATEGORIA_FORM.columns.actions,
      render: (categoria) => (
        <div className="flex flex-wrap gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openEditCategory(categoria)}
            aria-label={`${MESSAGES.actions.edit} ${categoria.nombre}`}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={categoria.activo ? "linkDelete" : "linkEdit"}
            onClick={() => handleCategoryStatus(categoria)}
            disabled={Boolean(updatingStatus)}
          >
            {categoria.activo
              ? ACCESORIO_FORM.deactivate
              : ACCESORIO_FORM.activate}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="w-full space-y-8 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-neutral-900">
            {ACCESORIO_FORM.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">{M.subtitle}</p>
        </div>
        <Button variant="compact" onClick={openCreate}>
          {ACCESORIO_FORM.createButton}
        </Button>
      </header>

      {!formOpen && crud.error && <Feedback type="error">{crud.error}</Feedback>}
      {!categoryFormOpen && categoriesCrud.error && (
        <Feedback type="error">{categoriesCrud.error}</Feedback>
      )}
      {crud.message && <Feedback type="success">{crud.message}</Feedback>}
      {categoriesCrud.message && (
        <Feedback type="success">{categoriesCrud.message}</Feedback>
      )}
      {notice && <Feedback type={notice.type}>{notice.text}</Feedback>}

      <section className="space-y-3">
        <DataTable
          columns={accessoryColumns}
          rows={crud.items}
          empty={crud.loading ? MESSAGES.loading : ACCESORIO_FORM.emptyText}
        />
      </section>

      <section className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-neutral-900">
              {ACCESORIO_FORM.categoryTitle}
            </h2>
          </div>
          <Button variant="compact" onClick={openCreateCategory}>
            {ACCESORIO_FORM.createCategoryButton}
          </Button>
        </header>
        <DataTable
          columns={categoryColumns}
          rows={categoriesCrud.items}
          empty={
            categoriesCrud.loading
              ? MESSAGES.loading
              : ACCESORIO_FORM.emptyCategories
          }
        />
      </section>

      {formOpen && (
        <AccesorioFormModal
          editing={Boolean(crud.editingId)}
          values={crud.values}
          onChange={crud.onChange}
          onSubmit={handleSubmit}
          onCancel={closeForm}
          saving={saving}
          error={crud.error}
          stock={editingItem}
          categories={categoriesCrud.items}
          categoriesLoading={categoriesCrud.loading}
        />
      )}

      {categoryFormOpen && (
        <CategoriaFormModal
          editing={Boolean(categoriesCrud.editingId)}
          values={categoriesCrud.values}
          onChange={categoriesCrud.onChange}
          onSubmit={handleCategorySubmit}
          onCancel={closeCategoryForm}
          saving={savingCategory}
          error={categoriesCrud.error}
        />
      )}
    </div>
  );
};

export default AdminAccesorios;
