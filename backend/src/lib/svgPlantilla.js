// Validador de la plantilla SVG de GraffiArt (versión 1).
//
// Un diseño de gabinete es un único archivo SVG con CUATRO vistas. Cada vista
// declara sus zonas personalizables y sus espacios para accesorios mediante
// atributos data-*. El administrador solo sube el archivo; este módulo
// comprueba que respete la plantilla antes de guardarlo.
//
// No usa dependencias externas: incluye un lector mínimo de XML que verifica
// que el archivo esté bien formado y rechaza contenido peligroso (scripts,
// eventos, referencias externas, DOCTYPE/ENTITY).
//
// ─────────────────────────── PLANTILLA v1 ───────────────────────────
//
// <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800" data-graffiart="1">
//
//   <g data-vista="superior" data-viewbox="0 0 400 400">   ← una por cada vista
//     <rect data-zona="superior-tapa" data-permite="color" .../>
//     <rect data-slot="superior-ventilador-1" data-accesorios="ventilador"
//           data-ocupa="superior-tapa" .../>
//   </g>
//   ... frontal, lateral-derecho, lateral-izquierdo ...
// </svg>
//
// • data-vista      superior | frontal | lateral-derecho | lateral-izquierdo
//                   (cada una exactamente una vez)
// • data-viewbox    "x y ancho alto": región del lienzo que ocupa esa vista
// • data-zona       id único de una zona personalizable (dentro de una vista)
//   data-permite    uno o más de: color, imagen (separados por espacio)
// • data-slot       id único de un espacio para accesorios (dentro de una vista)
//   data-accesorios tipos de accesorio compatibles (separados por espacio)
//   data-ocupa      (opcional) id de la zona de la MISMA vista que queda
//                   bloqueada para color/imagen cuando el slot tiene accesorio
//
// Los ids usan minúsculas, números y guiones: ej. "frontal-panel-1".

const MAX_BYTES = 1024 * 1024; // 1 MB
const MAX_ELEMENTOS = 20000;
const MAX_ERRORES = 15;

const VISTAS = ['superior', 'frontal', 'lateral-derecho', 'lateral-izquierdo'];
const NOMBRE_VISTA = {
  superior: 'superior',
  frontal: 'frontal',
  'lateral-derecho': 'lateral derecho',
  'lateral-izquierdo': 'lateral izquierdo',
};
const PERMITE_VALIDOS = ['color', 'imagen'];
const ID_VALIDO = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const MAX_ID = 60;
const XMLNS_SVG = 'http://www.w3.org/2000/svg';

// Elementos que pueden ejecutar código o cargar contenido externo.
const ELEMENTOS_PROHIBIDOS = new Set([
  'script', 'foreignobject', 'iframe', 'object', 'embed', 'audio', 'video',
  'set', 'animate', 'animatetransform', 'animatemotion', 'animatecolor',
]);

const IMAGEN_DATA_URI = /^data:image\/(?:png|jpe?g|webp|gif);base64,/i;

const ETIQUETA =
  /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[^\s=\/>"']+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/y;
const ATRIBUTO = /([^\s=\/>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;

const nombreLocal = (nombre) => nombre.split(':').pop().toLowerCase();

// Calcula el número de línea de forma incremental (los índices solo avanzan),
// para que archivos grandes no tarden más de lo necesario.
const crearContadorDeLineas = (texto) => {
  let posicion = 0;
  let linea = 1;
  return (indice) => {
    if (indice < posicion) {
      posicion = 0;
      linea = 1;
    }
    const limite = Math.min(indice, texto.length);
    for (let i = posicion; i < limite; i += 1) {
      if (texto.charCodeAt(i) === 10) linea += 1;
    }
    posicion = limite;
    return linea;
  };
};

// ───────────────────────── Lectura del XML ─────────────────────────
function parsear(texto, errores) {
  const lineaDe = crearContadorDeLineas(texto);
  const stack = [];
  const todos = [];
  let raiz = null;
  let i = 0;

  const agregarTexto = (fragmento, indice) => {
    if (!fragmento) return;
    if (stack.length === 0) {
      if (fragmento.trim()) {
        errores.push(
          `Hay texto fuera del elemento <svg> (línea ${lineaDe(indice)}).`,
        );
      }
      return;
    }
    stack[stack.length - 1].texto += fragmento;
  };

  while (i < texto.length) {
    const lt = texto.indexOf('<', i);
    if (lt === -1) {
      agregarTexto(texto.slice(i), i);
      break;
    }
    agregarTexto(texto.slice(i, lt), i);

    if (texto.startsWith('<!--', lt)) {
      const fin = texto.indexOf('-->', lt + 4);
      if (fin === -1) {
        errores.push('Hay un comentario sin cerrar.');
        return null;
      }
      i = fin + 3;
      continue;
    }

    if (texto.startsWith('<![CDATA[', lt)) {
      const fin = texto.indexOf(']]>', lt + 9);
      if (fin === -1) {
        errores.push('Hay una sección CDATA sin cerrar.');
        return null;
      }
      if (stack.length) stack[stack.length - 1].texto += texto.slice(lt + 9, fin);
      i = fin + 3;
      continue;
    }

    if (texto.startsWith('<?', lt)) {
      const fin = texto.indexOf('?>', lt + 2);
      if (fin === -1) {
        errores.push('Hay una instrucción <? ?> sin cerrar.');
        return null;
      }
      i = fin + 2;
      continue;
    }

    if (texto.startsWith('<!', lt)) {
      errores.push(
        'No se permiten declaraciones <!DOCTYPE> ni <!ENTITY> en el archivo SVG.',
      );
      return null;
    }

    ETIQUETA.lastIndex = lt;
    const m = ETIQUETA.exec(texto);
    if (!m) {
      errores.push(
        `El archivo no es un XML válido: etiqueta mal formada en la línea ${lineaDe(lt)}.`,
      );
      return null;
    }

    const [completa, cierre, nombre, atributosTexto, autocierre] = m;
    i = lt + completa.length;

    if (cierre) {
      if (atributosTexto.trim() || autocierre) {
        errores.push(
          `La etiqueta de cierre </${nombre}> es inválida (línea ${lineaDe(lt)}).`,
        );
        return null;
      }
      const abierto = stack.pop();
      if (!abierto || abierto.nombre !== nombre) {
        errores.push(
          `La etiqueta </${nombre}> no coincide con la que se abrió (línea ${lineaDe(lt)}).`,
        );
        return null;
      }
      continue;
    }

    const attrs = {};
    ATRIBUTO.lastIndex = 0;
    let a;
    while ((a = ATRIBUTO.exec(atributosTexto)) !== null) {
      const clave = a[1];
      if (Object.prototype.hasOwnProperty.call(attrs, clave)) {
        errores.push(
          `El atributo «${clave}» está repetido en <${nombre}> (línea ${lineaDe(lt)}).`,
        );
        return null;
      }
      attrs[clave] = a[2] !== undefined ? a[2] : a[3];
    }

    const nodo = {
      nombre,
      attrs,
      texto: '',
      padre: stack[stack.length - 1] || null,
      linea: lineaDe(lt),
      vista: null,
    };

    if (!nodo.padre) {
      if (raiz) {
        errores.push('El archivo contiene más de un elemento raíz.');
        return null;
      }
      raiz = nodo;
    }

    todos.push(nodo);
    if (todos.length > MAX_ELEMENTOS) {
      errores.push(`El SVG supera el máximo de ${MAX_ELEMENTOS} elementos.`);
      return null;
    }

    if (!autocierre) stack.push(nodo);
  }

  if (stack.length) {
    errores.push(`Falta cerrar la etiqueta <${stack[stack.length - 1].nombre}>.`);
    return null;
  }
  if (!raiz) {
    errores.push('El archivo no contiene ningún elemento <svg>.');
    return null;
  }

  return { raiz, todos };
}

// ───────────────────────── Reglas de seguridad ─────────────────────────
function revisarUrlsCss(css, descripcion, errores) {
  if (/@import/i.test(css)) {
    errores.push(`${descripcion} usa @import, que no está permitido.`);
  }
  const urls = /url\(\s*(['"]?)(.*?)\1\s*\)/gi;
  let u;
  while ((u = urls.exec(css)) !== null) {
    const destino = u[2].trim();
    if (!destino.startsWith('#') && !IMAGEN_DATA_URI.test(destino)) {
      errores.push(
        `${descripcion} referencia un recurso externo en url(): solo se permiten referencias internas (#id).`,
      );
    }
  }
}

function revisarSeguridad(todos, errores) {
  for (const nodo of todos) {
    const local = nombreLocal(nodo.nombre);

    if (ELEMENTOS_PROHIBIDOS.has(local)) {
      errores.push(
        `El elemento <${nodo.nombre}> no está permitido (línea ${nodo.linea}).`,
      );
    }

    if (local === 'style') {
      revisarUrlsCss(nodo.texto, `El bloque <style> (línea ${nodo.linea})`, errores);
    }

    for (const [clave, valor] of Object.entries(nodo.attrs)) {
      const claveMin = clave.toLowerCase();

      if (claveMin.startsWith('on')) {
        errores.push(
          `El atributo de evento «${clave}» no está permitido (línea ${nodo.linea}).`,
        );
        continue;
      }
      if (/javascript\s*:/i.test(valor)) {
        errores.push(
          `El atributo «${clave}» contiene código ejecutable (línea ${nodo.linea}).`,
        );
        continue;
      }
      if (claveMin === 'href' || claveMin === 'xlink:href') {
        const destino = valor.trim();
        if (!destino.startsWith('#') && !IMAGEN_DATA_URI.test(destino)) {
          errores.push(
            `El atributo «${clave}» (línea ${nodo.linea}) debe apuntar a un elemento interno (#id) o a una imagen incrustada.`,
          );
        }
      }
      if (claveMin === 'style') {
        revisarUrlsCss(
          valor,
          `El estilo del elemento <${nodo.nombre}> (línea ${nodo.linea})`,
          errores,
        );
      }
    }
  }
}

// ───────────────────────── Reglas de la plantilla ─────────────────────────
const separar = (valor) => (valor || '').split(/\s+/).filter(Boolean);

function viewBoxValido(valor) {
  const numeros = separar((valor || '').replace(/,/g, ' ')).map(Number);
  return (
    numeros.length === 4 &&
    numeros.every(Number.isFinite) &&
    numeros[2] > 0 &&
    numeros[3] > 0
  );
}

function idValido(id) {
  return typeof id === 'string' && id.length <= MAX_ID && ID_VALIDO.test(id);
}

function validarPlantilla(raiz, todos, errores) {
  if (nombreLocal(raiz.nombre) !== 'svg') {
    errores.push('El elemento raíz del archivo debe ser <svg>.');
    return null;
  }
  if (raiz.attrs.xmlns !== XMLNS_SVG) {
    errores.push(`El elemento <svg> debe declarar xmlns="${XMLNS_SVG}".`);
  }
  if (raiz.attrs['data-graffiart'] !== '1') {
    errores.push('El elemento <svg> debe incluir el atributo data-graffiart="1".');
  }
  if (!viewBoxValido(raiz.attrs.viewBox)) {
    errores.push(
      'El elemento <svg> debe tener un viewBox válido con cuatro números (por ejemplo "0 0 800 800").',
    );
  }

  const vistas = {};
  VISTAS.forEach((id) => {
    vistas[id] = { nodo: null, zonas: [], slots: [] };
  });

  // 1) Vistas
  for (const nodo of todos) {
    const idVista = nodo.attrs['data-vista'];
    if (idVista === undefined) continue;

    if (!VISTAS.includes(idVista)) {
      errores.push(
        `data-vista="${idVista}" no es válido (línea ${nodo.linea}). Valores permitidos: ${VISTAS.join(', ')}.`,
      );
      continue;
    }
    if (vistas[idVista].nodo) {
      errores.push(`La vista «${NOMBRE_VISTA[idVista]}» está declarada más de una vez.`);
      continue;
    }
    for (let p = nodo.padre; p; p = p.padre) {
      if (p.vista) {
        errores.push(
          `La vista «${NOMBRE_VISTA[idVista]}» está dentro de otra vista (línea ${nodo.linea}).`,
        );
        break;
      }
    }
    if (!viewBoxValido(nodo.attrs['data-viewbox'])) {
      errores.push(
        `La vista «${NOMBRE_VISTA[idVista]}» necesita data-viewbox="x y ancho alto" con números válidos.`,
      );
    }
    nodo.vista = idVista;
    vistas[idVista].nodo = nodo;
  }

  VISTAS.forEach((id) => {
    if (!vistas[id].nodo) {
      errores.push(`Falta la vista «${NOMBRE_VISTA[id]}» (data-vista="${id}").`);
    }
  });

  // 2) Zonas y espacios para accesorios
  const idsUsados = new Set();
  const vistaDe = (nodo) => {
    for (let p = nodo.padre; p; p = p.padre) if (p.vista) return p.vista;
    return null;
  };

  for (const nodo of todos) {
    const idZona = nodo.attrs['data-zona'];
    const idSlot = nodo.attrs['data-slot'];
    if (idZona === undefined && idSlot === undefined) continue;

    if (idZona !== undefined && idSlot !== undefined) {
      errores.push(
        `Un mismo elemento no puede ser zona y espacio de accesorio a la vez (línea ${nodo.linea}).`,
      );
      continue;
    }

    const esZona = idZona !== undefined;
    const id = esZona ? idZona : idSlot;
    const tipo = esZona ? 'La zona' : 'El espacio de accesorio';
    const vista = vistaDe(nodo);

    if (!vista) {
      errores.push(
        `${tipo} «${id}» (línea ${nodo.linea}) está fuera de las cuatro vistas.`,
      );
      continue;
    }
    if (!idValido(id)) {
      errores.push(
        `${tipo} «${id}» tiene un id inválido (línea ${nodo.linea}). Usá minúsculas, números y guiones, por ejemplo "frontal-panel-1".`,
      );
      continue;
    }
    if (idsUsados.has(id)) {
      errores.push(
        `El id «${id}» está repetido: cada zona y cada espacio necesita un id único.`,
      );
      continue;
    }
    idsUsados.add(id);

    if (esZona) {
      const permite = separar(nodo.attrs['data-permite']);
      const invalidos = permite.filter((p) => !PERMITE_VALIDOS.includes(p));
      if (permite.length === 0) {
        errores.push(
          `La zona «${id}» necesita data-permite con "color", "imagen" o ambos.`,
        );
      } else if (invalidos.length) {
        errores.push(
          `La zona «${id}» tiene valores inválidos en data-permite: ${invalidos.join(', ')}. Permitidos: ${PERMITE_VALIDOS.join(', ')}.`,
        );
      }
      vistas[vista].zonas.push({ id, permite });
    } else {
      const accesorios = separar(nodo.attrs['data-accesorios']);
      if (accesorios.length === 0) {
        errores.push(
          `El espacio «${id}» necesita data-accesorios con al menos un tipo de accesorio compatible.`,
        );
      } else if (!accesorios.every(idValido)) {
        errores.push(
          `El espacio «${id}» tiene tipos de accesorio inválidos en data-accesorios (minúsculas, números y guiones).`,
        );
      }
      const ocupa = nodo.attrs['data-ocupa'];
      vistas[vista].slots.push({
        id,
        accesorios,
        ocupa: ocupa === undefined || ocupa === '' ? null : ocupa,
      });
    }
  }

  // 3) Cada vista debe tener zonas, y data-ocupa debe apuntar a una zona de su vista
  VISTAS.forEach((idVista) => {
    const vista = vistas[idVista];
    if (!vista.nodo) return;

    if (vista.zonas.length === 0) {
      errores.push(
        `La vista «${NOMBRE_VISTA[idVista]}» no declara ninguna zona personalizable (data-zona).`,
      );
    }
    const zonasIds = new Set(vista.zonas.map((z) => z.id));
    vista.slots.forEach((slot) => {
      if (slot.ocupa && !zonasIds.has(slot.ocupa)) {
        errores.push(
          `El espacio «${slot.id}» indica data-ocupa="${slot.ocupa}", pero esa zona no existe en la vista «${NOMBRE_VISTA[idVista]}».`,
        );
      }
    });
  });

  return Object.fromEntries(
    VISTAS.map((id) => [id, { zonas: vistas[id].zonas, slots: vistas[id].slots }]),
  );
}

// ───────────────────────── API pública ─────────────────────────
// Devuelve { valido, errores, vistas }.
function validarSvgDiseno(contenido) {
  const errores = [];

  if (typeof contenido !== 'string' || !contenido.trim()) {
    return { valido: false, errores: ['El archivo SVG está vacío.'], vistas: null };
  }
  if (Buffer.byteLength(contenido, 'utf8') > MAX_BYTES) {
    return {
      valido: false,
      errores: [`El archivo SVG no puede superar los ${MAX_BYTES / 1024 / 1024} MB.`],
      vistas: null,
    };
  }

  const texto = contenido.replace(/^\uFEFF/, '');
  const parseado = parsear(texto, errores);
  if (!parseado) return { valido: false, errores, vistas: null };

  revisarSeguridad(parseado.todos, errores);
  const vistas = validarPlantilla(parseado.raiz, parseado.todos, errores);

  return {
    valido: errores.length === 0,
    errores: errores.slice(0, MAX_ERRORES),
    vistas: errores.length === 0 ? vistas : null,
  };
}

// Resumen liviano para el listado del panel.
function resumirVistas(vistas) {
  if (!vistas) return null;
  const porVista = {};
  let zonas = 0;
  let slots = 0;
  VISTAS.forEach((id) => {
    const v = vistas[id] || { zonas: [], slots: [] };
    porVista[id] = { zonas: v.zonas.length, slots: v.slots.length };
    zonas += v.zonas.length;
    slots += v.slots.length;
  });
  return { porVista, totalZonas: zonas, totalSlots: slots };
}

module.exports = { validarSvgDiseno, resumirVistas, VISTAS, MAX_BYTES };