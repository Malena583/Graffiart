// frontend/src/constants/DISENOS.js
// Textos y configuración del CRUD de Diseños de gabinete (catálogo administrado).

// Etiquetas para los mensajes de validación (schemas/disenoGabinete.js).
export const DISENO_LABELS = {
  name: "El nombre",
  description: "La descripción",
};

export const DISENO_MAX_SVG_BYTES = 1024 * 1024; // 1 MB, igual que en el backend

export const DISENO_FORM = {
  initialValues: {
    nombre: "",
    descripcion: "",
    activo: "true",
    tamanos: [],
    svg: "",
    svgNombreArchivo: "",
    tieneSvg: "false",
  },
  fields: {
    nombre: {
      name: "nombre",
      label: "Nombre",
      placeholder: "Gabinete clásico",
      maxLength: 120,
    },
    descripcion: {
      name: "descripcion",
      label: "Descripción",
      type: "textarea",
      placeholder: "Describí la forma y estructura física del gabinete.",
      maxLength: 2000,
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
  sizesLabel: "Tamaños compatibles",
  sizesEmpty:
    "Todavía no hay tamaños creados. Creá al menos uno en la sección Tamaños.",
  sizeInactive: "inactivo",
  svgLabel: "Archivo SVG",
  svgSelect: "Seleccionar archivo SVG",
  svgReplace: "Reemplazar archivo SVG",
  svgCurrent: "Archivo actual",
  svgKeep: "Si no seleccionás otro, se conserva el SVG actual.",
  svgHint: "Solo archivos .svg que respeten la plantilla de GraffiArt. Máximo 1 MB.",
  previewTitle: "Vista previa de las cuatro vistas",
  previewHighlight: "Resaltar zonas (azul) y espacios de accesorios (naranja)",
  previewEmpty: "Seleccioná un archivo SVG para ver su vista previa.",
  previewFailed: "No se pudo mostrar la vista.",
  columns: {
    name: "Diseño",
    sizes: "Tamaños",
    views: "Vistas",
    status: "Estado",
    actions: "Acciones",
  },
  pageTitle: "Diseños",
  createButton: "Crear diseño",
  createTitle: "Crear diseño",
  editTitle: "Editar diseño",
  createLabel: "Guardar",
  statusActive: "Activo",
  statusInactive: "Inactivo",
  activate: "Activar",
  deactivate: "Desactivar",
  emptyText: "Todavía no hay diseños registrados.",
  noSvg: "Sin SVG",
  noSizes: "Sin tamaños",
  zones: (n) => (n === 1 ? "1 zona" : `${n} zonas`),
  slots: (n) => (n === 1 ? "1 espacio" : `${n} espacios`),
};

// Guía rápida de la plantilla SVG, visible dentro del formulario.
export const DISENO_TEMPLATE_HELP = {
  title: "¿Cómo debe ser el SVG? (plantilla GraffiArt v1)",
  intro:
    "El archivo contiene las cuatro vistas del gabinete. Cada una declara sus zonas personalizables y sus espacios para accesorios con atributos data-*:",
  items: [
    "<svg> debe llevar xmlns, un viewBox y data-graffiart=\"1\".",
    "Vistas (una de cada una): data-vista=\"superior\", \"frontal\", \"lateral-derecho\" y \"lateral-izquierdo\", cada una con data-viewbox=\"x y ancho alto\".",
    "Zona personalizable: data-zona=\"id-unico\" + data-permite=\"color\", \"imagen\" o \"color imagen\".",
    "Espacio para accesorio: data-slot=\"id-unico\" + data-accesorios=\"tipo1 tipo2\". Opcional: data-ocupa=\"id-de-una-zona-de-la-misma-vista\" (esa zona queda sin color ni imagen mientras haya un accesorio).",
    "Los ids usan minúsculas, números y guiones (por ejemplo frontal-panel-1) y no se pueden repetir en el archivo.",
    "No se permiten scripts, eventos, recursos externos ni elementos <foreignObject>.",
  ],
  footer:
    "Si el archivo no cumple la plantilla, el sistema lo rechaza indicando qué corregir.",
};

export const DISENO_MESSAGES = {
  subtitle:
    "Administrá las formas y estructuras físicas de gabinete que los clientes pueden elegir como base. Los diseños desactivados dejan de ofrecerse, pero se conservan en pedidos y diseños guardados.",
  loadError: "No se pudieron cargar los diseños.",
  loadDetailError: "No se pudo cargar el diseño seleccionado.",
  sizesLoadError: "No se pudieron cargar los tamaños disponibles.",
  saveError: "No se pudo guardar el diseño.",
  deleteError: "No se pudo eliminar el diseño.",
  statusError: "No se pudo cambiar el estado del diseño.",
  created: "Diseño creado correctamente.",
  updated: "Diseño actualizado correctamente.",
  deleted: "Diseño eliminado correctamente.",
  activated: (nombre) => `El diseño «${nombre}» quedó activo.`,
  deactivated: (nombre) =>
    `El diseño «${nombre}» quedó inactivo y ya no se ofrece a los clientes.`,
  authError:
    "Necesitás iniciar sesión como administrador para modificar diseños.",
  fileNotSvg: "El archivo debe tener extensión .svg.",
  fileEmpty: "El archivo seleccionado está vacío.",
  fileTooBig: "El archivo SVG no puede superar 1 MB.",
  fileReadError: "No se pudo leer el archivo seleccionado.",
  fileNotReadable:
    "El contenido no parece un SVG válido. Revisá que el archivo no esté dañado.",
};