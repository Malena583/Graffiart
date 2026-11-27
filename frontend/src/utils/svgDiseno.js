// frontend/src/utils/svgDiseno.js
// Utilidades para trabajar con las plantillas SVG de los diseños de gabinete.
// La validación completa de la plantilla la hace el backend; acá solo se lee el
// archivo y se arman las vistas previas.

import { DISENO_MAX_SVG_BYTES, DISENO_MESSAGES as M } from "../constants/DISENOS";

export const VISTAS = [
  { id: "superior", label: "Superior" },
  { id: "frontal", label: "Frontal" },
  { id: "lateral-derecho", label: "Lateral derecho" },
  { id: "lateral-izquierdo", label: "Lateral izquierdo" },
];

// Lee un archivo SVG elegido por el usuario y devuelve su texto.
// Lanza un Error con un mensaje listo para mostrar si no es utilizable.
export const leerArchivoSvg = (archivo) =>
  new Promise((resolve, reject) => {
    if (!/\.svg$/i.test(archivo.name)) return reject(new Error(M.fileNotSvg));
    if (archivo.size === 0) return reject(new Error(M.fileEmpty));
    if (archivo.size > DISENO_MAX_SVG_BYTES) return reject(new Error(M.fileTooBig));

    const lector = new FileReader();
    lector.onload = () => {
      const texto = typeof lector.result === "string" ? lector.result : "";
      if (!texto.trim()) return reject(new Error(M.fileEmpty));
      if (!/<svg[\s>]/i.test(texto)) return reject(new Error(M.fileNotReadable));
      resolve(texto);
    };
    lector.onerror = () => reject(new Error(M.fileReadError));
    lector.readAsText(archivo);
  });

const parsearSvg = (texto) => {
  const doc = new DOMParser().parseFromString(texto, "image/svg+xml");
  if (doc.querySelector("parsererror")) return null;
  return doc.documentElement?.localName === "svg" ? doc : null;
};

const marcar = (elementos, color) => {
  elementos.forEach((el) => {
    el.setAttribute("stroke", color);
    el.setAttribute("stroke-width", "3");
    el.setAttribute("stroke-dasharray", "8 5");
  });
};

// Genera una imagen (data URI) con UNA sola vista del SVG. Se usa dentro de un
// <img>, donde el navegador no ejecuta scripts ni carga recursos externos.
// Devuelve "" si el SVG no se puede interpretar o falta esa vista.
export const crearVistaPrevia = (
  texto,
  vistaId,
  { resaltar = false, colorHex, preserveAspectRatio } = {},
) => {
  if (!texto) return "";
  const doc = parsearSvg(texto);
  if (!doc) return "";

  const raiz = doc.documentElement;
  const vistas = Array.from(raiz.querySelectorAll("[data-vista]"));
  const objetivo = vistas.find((v) => v.getAttribute("data-vista") === vistaId);
  const viewBox = objetivo?.getAttribute("data-viewbox");
  if (!objetivo || !viewBox) return "";

  // Se ocultan las demás vistas y se recorta el lienzo a la región de esta
  vistas.forEach((v) => {
    if (v !== objetivo) v.setAttribute("display", "none");
  });
  raiz.setAttribute("viewBox", viewBox.replace(/,/g, " ").trim());
  raiz.removeAttribute("width");
  raiz.removeAttribute("height");
  if (preserveAspectRatio) {
    raiz.setAttribute("preserveAspectRatio", preserveAspectRatio);
  }

  if (/^#[0-9a-f]{6}$/i.test(colorHex || "")) {
    Array.from(objetivo.querySelectorAll("[data-zona]")).forEach((zona) => {
      const permiteColor = (zona.getAttribute("data-permite") || "")
        .split(/[\s|]+/)
        .includes("color");
      if (!permiteColor) return;

      [zona, ...zona.querySelectorAll("[fill]")].forEach((elemento) => {
        if (elemento.getAttribute("fill")?.trim().toLowerCase() !== "none") {
          elemento.setAttribute("fill", colorHex);
        }
      });
    });
  }

  if (resaltar) {
    marcar(objetivo.querySelectorAll("[data-zona]"), "#2563eb");
    marcar(objetivo.querySelectorAll("[data-slot]"), "#ea580c");
  }

  const serializado = new XMLSerializer().serializeToString(raiz);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serializado)}`;
};