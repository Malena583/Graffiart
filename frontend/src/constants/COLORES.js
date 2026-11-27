
// frontend/src/constants/COLORES.js
// Textos y configuración del CRUD de colores de personalización.
 
// Etiquetas para los mensajes de validación.
export const COLOR_LABELS = {
  name: "El nombre",
  pantone: "El código Pantone Solid Coated (C)",
};
 
export const COLOR_PANTONE_PATTERN = /^\d{1,5} C$/;
 
export const COLOR_FORM = {
  initialValues: {
    nombre: "",
    codigoPantone: "",
    activo: "false",
  },
  fields: {
    nombre: {
      name: "nombre",
      label: "Nombre",
      placeholder: "Rojo intenso",
      maxLength: 50,
    },
    codigoPantone: {
      name: "codigoPantone",
      label: "Código Pantone Solid Coated (C)",
      placeholder: "185 C",
      maxLength: 20,
    },
    activo: {
      name: "activo",
      label: "Estado",
      type: "select",
      options: [
        { value: "true", label: "Activo" },
        { value: "false", label: "Inactivo" },
      ],
    },
  },
  columns: {
    name: "Nombre",
    pantone: "Pantone Solid Coated (C)",
    status: "Estado",
    actions: "Acciones",
  },
  pageTitle: "Colores",
  createButton: "Crear color",
  createTitle: "Crear color",
  editTitle: "Editar color",
  createLabel: "Guardar",
  statusActive: "Activo",
  statusInactive: "Inactivo",
  activate: "Activar",
  deactivate: "Desactivar",
  emptyText: "Todavía no hay colores registrados.",
};
 
export const COLOR_MESSAGES = {
  subtitle:
    "Administrá los colores Pantone Solid Coated (C). Los colores sin código quedan inactivos hasta que se les asigne una referencia válida.",
  loadError: "No se pudieron cargar los colores.",
  saveError: "No se pudo guardar el color.",
  deleteError: "No se pudo eliminar el color.",
  statusError: "No se pudo cambiar el estado del color.",
  created: "Color creado correctamente.",
  updated: "Color actualizado correctamente.",
  deleted: "Color eliminado correctamente.",
  activated: (nombre) => `El color «${nombre}» quedó activo.`,
  deactivated: (nombre) =>
    `El color «${nombre}» quedó inactivo y ya no se ofrece en el configurador.`,
  pendingCode: "Pendiente de asignación",
  pantoneFormatError:
    "Ingresá un código Pantone Solid Coated (C), por ejemplo 185 C.",
  authError:
    "Necesitás iniciar sesión como administrador para modificar colores.",
};