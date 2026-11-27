import { useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import {
  COMPONENTE_PC_FORM,
  COMPONENTE_PC_MESSAGES as M,
} from "../../constants/COMPONENTES_PC";
import { CATEGORIA_FORM } from "../../constants/FORMS";
import { MESSAGES } from "../../constants/MESSAGES";
import useCrudResource from "../../hooks/useCrudResource";
import {
  categoriaComponenteSchema,
  componentePCSchema,
} from "../../schemas/componentePC";
import categoriaComponenteService from "../../services/categoriaComponenteService";
import componentePCService from "../../services/componentePCService";
import { getErrorMessage } from "../../utils/errors";
import { formatPrice } from "../../utils/format";
import CategoriaFormModal from "../AdminCategorias/CategoriaFormModal";
import ComponentePCFormModal from "./ComponentePCFormModal";

const mapError = (error, fallback) =>
  [401, 403].includes(error?.response?.status)
    ? M.authError
    : getErrorMessage(error, fallback);

const toFormValues = (componente) => ({
  nombre: componente.nombre,
  categoriaId: componente.categoriaId,
  marca: componente.marca ?? "",
  modelo: componente.modelo ?? "",
  especificaciones: componente.especificaciones
    ? JSON.stringify(componente.especificaciones, null, 2)
    : "",
  costoUnitario: componente.costoUnitario ?? "",
  precioVenta: componente.precioVenta ?? "",
  stockMinimo: componente.stockMinimo ?? 0,
  descripcion: componente.descripcion ?? "",
  anchoCm: componente.anchoCm ?? "",
  altoCm: componente.altoCm ?? "",
  profundidadCm: componente.profundidadCm ?? "",
});

const formatDimensions = (componente) => {
  const values = [
    componente.anchoCm,
    componente.altoCm,
    componente.profundidadCm,
  ];
  if (values.some((value) => value === null || value === undefined || value === "")) {
    return COMPONENTE_PC_FORM.dimensions.empty;
  }
  return `${values.join(COMPONENTE_PC_FORM.dimensions.separator)}${COMPONENTE_PC_FORM.dimensions.unit}`;
};

const categoryMessages = {
  loadError: M.categoryLoadError,
  saveError: M.categorySaveError,
  created: M.categoryCreated,
  updated: M.categoryUpdated,
};

const AdminComponentesPC = () => {
  const crud = useCrudResource({
    key: "componentes-pc",
    service: componentePCService,
    schema: componentePCSchema,
    initialValues: COMPONENTE_PC_FORM.initialValues,
    toFormValues,
    messages: M,
    mapError,
  });
  const categoriesCrud = useCrudResource({
    key: "categorias-componentes",
    service: categoriaComponenteService,
    schema: categoriaComponenteSchema,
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
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [notice, setNotice] = useState(null);
  const editingItem = crud.items.find((item) => item.id === crud.editingId);

  const openCreate = () => {
    setNotice(null);
    crud.cancelEdit();
    setFormOpen(true);
  };

  const openEdit = (componente) => {
    setNotice(null);
    crud.startEdit(componente);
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

  const handleComponentStatus = async (componente) => {
    setNotice(null);
    setUpdatingStatus(true);
    try {
      await componentePCService.cambiarEstado(
        componente.id,
        !componente.activo,
      );
      setNotice({
        type: "success",
        text: componente.activo
          ? M.deactivated(componente.nombre)
          : M.activated(componente.nombre),
      });
      crud.reload();
    } catch (error) {
      setNotice({ type: "error", text: mapError(error, M.statusError) });
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleCategoryStatus = async (categoria) => {
    setNotice(null);
    setUpdatingStatus(true);
    try {
      await categoriaComponenteService.cambiarEstado(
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
      setUpdatingStatus(false);
    }
  };

  const componentColumns = [
    {
      header: COMPONENTE_PC_FORM.columns.name,
      render: (componente) => (
        <div>
          <div className="font-medium text-neutral-900">{componente.nombre}</div>
          {componente.descripcion && (
            <div className="line-clamp-1 max-w-xs text-xs text-neutral-500">
              {componente.descripcion}
            </div>
          )}
        </div>
      ),
    },
    {
      header: COMPONENTE_PC_FORM.columns.category,
      render: (componente) => componente.categoria?.nombre || "-",
    },
    { header: COMPONENTE_PC_FORM.columns.brand, key: "marca" },
    { header: COMPONENTE_PC_FORM.columns.model, key: "modelo" },
    {
      header: COMPONENTE_PC_FORM.columns.dimensions,
      render: formatDimensions,
    },
    {
      header: COMPONENTE_PC_FORM.columns.cost,
      render: (componente) => formatPrice(componente.costoUnitario),
    },
    {
      header: COMPONENTE_PC_FORM.columns.price,
      render: (componente) => formatPrice(componente.precioVenta),
    },
    {
      header: COMPONENTE_PC_FORM.columns.currentStock,
      render: (componente) => (
        <span
          className={
            componente.stockActual < componente.stockMinimo
              ? "font-medium text-red-700"
              : undefined
          }
        >
          {componente.stockActual}
        </span>
      ),
    },
    {
      header: COMPONENTE_PC_FORM.columns.minimumStock,
      key: "stockMinimo",
    },
    {
      header: COMPONENTE_PC_FORM.columns.status,
      render: (componente) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            componente.activo
              ? "bg-green-100 text-green-800"
              : "bg-neutral-200 text-neutral-600"
          }`}
        >
          {componente.activo
            ? COMPONENTE_PC_FORM.statusActive
            : COMPONENTE_PC_FORM.statusInactive}
        </span>
      ),
    },
    {
      header: COMPONENTE_PC_FORM.columns.actions,
      render: (componente) => (
        <div className="flex flex-wrap gap-4">
          <Button
            variant="linkEdit"
            onClick={() => openEdit(componente)}
            aria-label={`${MESSAGES.actions.edit} ${componente.nombre}`}
          >
            {MESSAGES.actions.edit}
          </Button>
          <Button
            variant={componente.activo ? "linkDelete" : "linkEdit"}
            onClick={() => handleComponentStatus(componente)}
            disabled={updatingStatus}
          >
            {componente.activo
              ? COMPONENTE_PC_FORM.deactivate
              : COMPONENTE_PC_FORM.activate}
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
      header: COMPONENTE_PC_FORM.columns.status,
      render: (categoria) => (
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
            categoria.activo
              ? "bg-green-100 text-green-800"
              : "bg-neutral-200 text-neutral-600"
          }`}
        >
          {categoria.activo
            ? COMPONENTE_PC_FORM.statusActive
            : COMPONENTE_PC_FORM.statusInactive}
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
            disabled={updatingStatus}
          >
            {categoria.activo
              ? COMPONENTE_PC_FORM.deactivate
              : COMPONENTE_PC_FORM.activate}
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
            {COMPONENTE_PC_FORM.pageTitle}
          </h1>
          <p className="mt-1 text-sm text-neutral-500">{M.subtitle}</p>
        </div>
        <Button variant="compact" onClick={openCreate}>
          {COMPONENTE_PC_FORM.createButton}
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

      <DataTable
        columns={componentColumns}
        rows={crud.items}
        empty={crud.loading ? MESSAGES.loading : COMPONENTE_PC_FORM.emptyText}
      />

      <section className="space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-semibold text-neutral-900">
            {COMPONENTE_PC_FORM.categoryTitle}
          </h2>
          <Button variant="compact" onClick={openCreateCategory}>
            {COMPONENTE_PC_FORM.createCategoryButton}
          </Button>
        </header>
        <DataTable
          columns={categoryColumns}
          rows={categoriesCrud.items}
          empty={
            categoriesCrud.loading
              ? MESSAGES.loading
              : COMPONENTE_PC_FORM.emptyCategories
          }
        />
      </section>

      {formOpen && (
        <ComponentePCFormModal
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

export default AdminComponentesPC;
