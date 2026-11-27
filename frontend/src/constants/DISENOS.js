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
    locations: "Ubicaciones",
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
  locationsButton: "Ubicaciones",
  emptyText: "Todavía no hay diseños registrados.",
  noSvg: "Sin SVG",
  noSizes: "Sin tamaños",
  zones: (n) => (n === 1 ? "1 zona" : `${n} zonas`),
  slots: (n) => (n === 1 ? "1 espacio" : `${n} espacios`),
};

export const POSICION_MONTAJE_LABELS = {
  width: "El ancho máximo",
  height: "El alto máximo",
  depth: "La profundidad máxima",
};

export const POSICION_MONTAJE_FORM = {
  title: (diseno) => `Ubicaciones · ${diseno}`,
  createTitle: "Crear ubicación",
  editTitle: "Editar ubicación",
  createButton: "Nueva ubicación",
  saveButton: "Guardar ubicación",
  fields: {
    nombre: {
      name: "nombre",
      label: "Nombre",
      placeholder: "Ventilador frontal",
      maxLength: 100,
    },
    slotSvgId: {
      name: "slotSvgId",
      label: "Slot del SVG",
      type: "select",
      placeholder: "Seleccioná un slot",
    },
    tipoElemento: {
      name: "tipoElemento",
      label: "Tipo de elemento",
      type: "select",
      options: [
        { value: "ACCESORIO", label: "Accesorio" },
        { value: "COMPONENTE", label: "Componente" },
      ],
    },
    categoriaId: {
      name: "categoriaId",
      label: "Categoría",
      type: "select",
      placeholder: "Seleccioná una categoría",
    },
    anchoMaxCm: {
      name: "anchoMaxCm",
      label: "Ancho máximo (cm)",
      type: "number",
      min: 0,
      step: 0.1,
    },
    altoMaxCm: {
      name: "altoMaxCm",
      label: "Alto máximo (cm)",
      type: "number",
      min: 0,
      step: 0.1,
    },
    profundidadMaxCm: {
      name: "profundidadMaxCm",
      label: "Profundidad máxima (cm)",
      type: "number",
      min: 0,
      step: 0.1,
    },
    cantidadMax: {
      name: "cantidadMax",
      label: "Cantidad máxima",
      type: "number",
      min: 1,
      step: 1,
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
    slot: "Slot del SVG",
    category: "Elemento permitido",
    dimensions: "Medidas máximas (cm)",
    quantity: "Cantidad máxima",
    status: "Estado",
    actions: "Acciones",
  },
  statusActive: "Activo",
  statusInactive: "Inactivo",
  showInactive: "Mostrar ubicaciones inactivas",
  noLocations: "Este diseño todavía no tiene ubicaciones.",
  noActiveLocations: "No hay ubicaciones activas para este diseño.",
  noSlots: "El SVG no tiene slots disponibles para asignar.",
  slotUnavailable: "El slot guardado ya no aparece en el SVG. Elegí otro slot.",
  slotsHelp: "Los slots se detectan automáticamente desde el SVG guardado.",
  categoryLoadError: "No se pudieron cargar las categorías.",
  deactivate: "Desactivar",
  activate: "Activar",
  cancel: "Cancelar",
  widthShort: "A",
  heightShort: "H",
  depthShort: "P",
  unavailableCategory: "Categoría no disponible",
};

export const POSICION_MONTAJE_MESSAGES = {
  subtitle: "Administrá los elementos que pueden instalarse en las ubicaciones del diseño.",
  loadError: "No se pudieron cargar las ubicaciones.",
  slotsLoadError: "No se pudieron obtener los slots del SVG.",
  saveError: "No se pudo guardar la ubicación.",
  deactivateError: "No se pudo desactivar la ubicación.",
  nameRequired: "Ingresá el nombre de la ubicación.",
  nameMax: "El nombre no puede superar los 100 caracteres.",
  slotRequired: "Seleccioná un slot del SVG.",
  slotMax: "El slot no puede superar los 100 caracteres.",
  elementTypeRequired: "Seleccioná si la ubicación admite un accesorio o componente.",
  categoryRequired: "Seleccioná una categoría activa.",
  dimensionMin: (label) => `${label} debe ser mayor o igual a 0.`,
  dimensionMax: (label) => `${label} no puede superar 99999,9 cm.`,
  dimensionPrecision: (label) => `${label} admite como máximo un decimal.`,
  quantityType: "La cantidad máxima debe ser un número entero.",
  quantityInteger: "La cantidad máxima debe ser un número entero.",
  quantityMin: "La cantidad máxima debe ser al menos 1.",
  quantityRequired: "Ingresá la cantidad máxima.",
  statusRequired: "Seleccioná el estado de la ubicación.",
  created: "Ubicación creada correctamente.",
  updated: "Ubicación actualizada correctamente.",
  deactivated: "Ubicación desactivada correctamente.",
  activated: "Ubicación activada correctamente.",
  positionStatusError: "No se pudo cambiar el estado de la ubicación.",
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