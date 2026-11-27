// frontend/src/constants/TECNICOS.js
// Textos y configuración del módulo de Gestión de Técnicos.

// Etiquetas para los mensajes de validación (schemas/tecnico.js).
export const TECNICO_LABELS = {
  name: "El nombre",
  surname: "El apellido",
  email: "El email",
  phone: "El teléfono",
  password: "La contraseña",
};

export const TECNICO_MAX_TEXT = 191; // igual que las columnas de la tabla usuario
export const TECNICO_MIN_PASSWORD = 8;
export const TECNICO_MAX_PASSWORD_BYTES = 72; // límite de bcrypt

export const TECNICO_FORM = {
  initialValues: {
    nombre: "",
    apellido: "",
    email: "",
    telefono: "",
    password: "",
    editando: "false",
  },
  fields: {
    nombre: {
      name: "nombre",
      label: "Nombre",
      placeholder: "Mateo",
      maxLength: TECNICO_MAX_TEXT,
    },
    apellido: {
      name: "apellido",
      label: "Apellido",
      placeholder: "Bernal",
      maxLength: TECNICO_MAX_TEXT,
    },
    email: {
      name: "email",
      label: "Email",
      type: "email",
      placeholder: "tecnico@correo.com",
      maxLength: TECNICO_MAX_TEXT,
    },
    telefono: {
      name: "telefono",
      label: "Teléfono (opcional)",
      placeholder: "+54 9 11 1234-5678",
      maxLength: TECNICO_MAX_TEXT,
    },
    password: {
      name: "password",
      createLabel: "Contraseña",
      editLabel: "Nueva contraseña (opcional)",
      createPlaceholder: "Mínimo 8 caracteres",
      editPlaceholder: "Dejala vacía para conservar la actual",
    },
  },
  roleNote: "La cuenta se crea con el rol Técnico.",
  passwordKeepNote:
    "Si escribís una contraseña nueva, reemplaza a la actual. Si la dejás vacía, se conserva.",
  showPassword: "Ver contraseña",
  hidePassword: "Ocultar contraseña",
  columns: {
    name: "Técnico",
    contact: "Contacto",
    registered: "Registro",
    status: "Estado",
    actions: "Acciones",
  },
  pageTitle: "Técnicos",
  createButton: "Registrar técnico",
  createTitle: "Registrar técnico",
  editTitle: "Editar técnico",
  detailTitle: "Datos del técnico",
  createLabel: "Registrar",
  statusActive: "Activo",
  statusInactive: "Inactivo",
  activate: "Activar",
  deactivate: "Desactivar",
  view: "Ver",
  noPhone: "Sin teléfono",
  emptyText: "Todavía no hay técnicos registrados.",
  detail: {
    name: "Nombre completo",
    email: "Email",
    phone: "Teléfono",
    role: "Rol",
    roleValue: "Técnico",
    status: "Estado de la cuenta",
    registered: "Fecha de registro",
    close: "Cerrar",
  },
};

export const TECNICO_MESSAGES = {
  subtitle:
    "Administrá las cuentas de los técnicos. Las cuentas no se eliminan: se pueden desactivar y volver a activar cuando haga falta.",
  loadError: "No se pudieron cargar los técnicos.",
  loadDetailError: "No se pudieron cargar los datos del técnico.",
  saveError: "No se pudo guardar el técnico.",
  deleteError: "No se pudo eliminar el técnico.",
  statusError: "No se pudo cambiar el estado de la cuenta.",
  created: "Técnico registrado correctamente.",
  updated: "Técnico actualizado correctamente.",
  deleted: "Técnico eliminado correctamente.",
  activated: (nombre) => `La cuenta de ${nombre} quedó activa.`,
  deactivated: (nombre) => `La cuenta de ${nombre} quedó inactiva.`,
  confirmDeactivateTitle: "Desactivar cuenta",
  confirmDeactivateText: (nombre) =>
    `¿Seguro que querés desactivar la cuenta de ${nombre}?`,
  confirmDeactivateNote:
    "La cuenta no se elimina: podés volver a activarla cuando quieras.",
  passwordRequired: "La contraseña es obligatoria.",
  passwordMax: "La contraseña es demasiado larga.",
  authError:
    "Necesitás iniciar sesión como administrador para gestionar técnicos.",
};