const test = require('node:test');
const assert = require('node:assert/strict');
const { AppDataSource } = require('../src/lib/data-source');
const {
  listarUbicaciones,
  listarSlotsSvg,
  crearUbicacion,
  editarUbicacion,
  desactivarUbicacion,
} = require('../src/controllers/posicionesMontajeDiseno.controller');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" data-graffiart="1">
  <g data-vista="superior" data-viewbox="0 0 250 250">
    <rect data-zona="zona-superior" data-permite="color" />
    <rect data-slot="slot-superior-1" data-accesorios="ventilador" />
    <rect data-slot="slot-superior-2" data-accesorios="ventilador" />
  </g>
  <g data-vista="frontal" data-viewbox="0 0 250 250">
    <rect data-zona="zona-frontal" data-permite="color" />
  </g>
  <g data-vista="lateral-derecho" data-viewbox="0 0 250 250">
    <rect data-zona="zona-lateral-derecho" data-permite="color" />
  </g>
  <g data-vista="lateral-izquierdo" data-viewbox="0 0 250 250">
    <rect data-zona="zona-lateral-izquierdo" data-permite="color" />
  </g>
</svg>`;

function respuestaFalsa() {
  return {
    statusCode: 200,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function prepararRepositorios() {
  const diseno = { id: 'diseno-1', svg };
  const posiciones = [];
  const categorias = {
    accesorio: { id: 'categoria-accesorio', activo: true },
    componente: { id: 'categoria-componente', activo: true },
    inactiva: { id: 'categoria-inactiva', activo: false },
  };
  let secuencia = 0;

  const disenoRepo = {
    findOne: async ({ where }) => (where.id === diseno.id ? diseno : null),
  };
  const posicionRepo = {
    create: (datos) => ({ ...datos }),
    save: async (datos) => {
      if (!datos.id) datos.id = `posicion-${++secuencia}`;
      const indice = posiciones.findIndex((posicion) => posicion.id === datos.id);
      if (indice === -1) posiciones.push(datos);
      else posiciones[indice] = datos;
      return datos;
    },
    find: async ({ where }) =>
      posiciones.filter(
        (posicion) =>
          posicion.disenoId === where.disenoId &&
          (where.activo === undefined || posicion.activo === where.activo),
      ),
    findOne: async ({ where }) =>
      posiciones.find(
        (posicion) =>
          posicion.id === where.id && posicion.disenoId === where.disenoId,
      ) ?? null,
    update: async ({ id, disenoId }, datos) => {
      const posicion = posiciones.find(
        (item) => item.id === id && item.disenoId === disenoId,
      );
      if (posicion) Object.assign(posicion, datos);
    },
  };

  const repositorios = {
    disenogabinete: disenoRepo,
    PosicionMontajeDiseno: posicionRepo,
    CategoriaAccesorio: {
      findOneBy: async ({ id }) =>
        Object.values(categorias).find(
          (categoria) => categoria.id === id && categoria.id !== 'categoria-componente',
        ) ?? null,
    },
    CategoriaComponente: {
      findOneBy: async ({ id }) =>
        Object.values(categorias).find(
          (categoria) => categoria.id === id && categoria.id !== 'categoria-accesorio',
        ) ?? null,
    },
  };

  return { repositorios, posiciones };
}

async function conRepositorios(repositorios, operacion) {
  const getRepositoryOriginal = AppDataSource.getRepository;
  AppDataSource.getRepository = (nombre) => {
    assert.ok(repositorios[nombre], `Repositorio inesperado: ${nombre}`);
    return repositorios[nombre];
  };
  try {
    await operacion();
  } finally {
    AppDataSource.getRepository = getRepositoryOriginal;
  }
}

const solicitudCrear = (campos) => ({
  params: { disenoId: 'diseno-1' },
  body: {
    nombre: 'Ventilador superior',
    slotSvgId: 'slot-superior-1',
    categoriaAccesorioId: 'categoria-accesorio',
    categoriaComponenteId: null,
    ...campos,
  },
});

test('crea ubicaciones para categorías de accesorio y componente', async () => {
  const { repositorios, posiciones } = prepararRepositorios();
  await conRepositorios(repositorios, async () => {
    const accesorioRes = respuestaFalsa();
    await crearUbicacion(solicitudCrear({}), accesorioRes);
    assert.equal(accesorioRes.statusCode, 201);
    assert.equal(
      accesorioRes.body.categoriaAccesorioId,
      'categoria-accesorio',
    );
    assert.equal(accesorioRes.body.categoriaComponenteId, null);

    const componenteRes = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({
        nombre: 'GPU lateral',
        slotSvgId: 'slot-superior-2',
        categoriaAccesorioId: null,
        categoriaComponenteId: 'categoria-componente',
      }),
      componenteRes,
    );
    assert.equal(componenteRes.statusCode, 201);
    assert.equal(componenteRes.body.categoriaAccesorioId, null);
    assert.equal(
      componenteRes.body.categoriaComponenteId,
      'categoria-componente',
    );
    assert.equal(posiciones.length, 2);
  });
});

test('rechaza la ausencia o combinación de ambas categorías', async () => {
  const { repositorios, posiciones } = prepararRepositorios();
  await conRepositorios(repositorios, async () => {
    const sinCategoria = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({
        categoriaAccesorioId: null,
        categoriaComponenteId: null,
      }),
      sinCategoria,
    );
    assert.equal(sinCategoria.statusCode, 400);

    const ambasCategorias = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({
        categoriaComponenteId: 'categoria-componente',
      }),
      ambasCategorias,
    );
    assert.equal(ambasCategorias.statusCode, 400);
    assert.equal(posiciones.length, 0);
  });
});

test('rechaza slots repetidos, categorías inactivas y valores físicos inválidos', async () => {
  const { repositorios, posiciones } = prepararRepositorios();
  await conRepositorios(repositorios, async () => {
    const primera = respuestaFalsa();
    await crearUbicacion(solicitudCrear({}), primera);
    assert.equal(primera.statusCode, 201);

    const repetida = respuestaFalsa();
    await crearUbicacion(solicitudCrear({}), repetida);
    assert.equal(repetida.statusCode, 409);

    const categoriaInactiva = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({ categoriaAccesorioId: 'categoria-inactiva' }),
      categoriaInactiva,
    );
    assert.equal(categoriaInactiva.statusCode, 400);

    const medidaNegativa = respuestaFalsa();
    await crearUbicacion(solicitudCrear({ anchoMaxCm: -1 }), medidaNegativa);
    assert.equal(medidaNegativa.statusCode, 400);

    const slotInexistente = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({ slotSvgId: 'slot-no-existe' }),
      slotInexistente,
    );
    assert.equal(slotInexistente.statusCode, 400);

    const medidaConDosDecimales = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({ anchoMaxCm: 1.25, slotSvgId: 'slot-superior-2' }),
      medidaConDosDecimales,
    );
    assert.equal(medidaConDosDecimales.statusCode, 400);

    const cantidadDecimal = respuestaFalsa();
    await crearUbicacion(
      solicitudCrear({ cantidadMax: 1.5, slotSvgId: 'slot-superior-2' }),
      cantidadDecimal,
    );
    assert.equal(cantidadDecimal.statusCode, 400);
    assert.equal(posiciones.length, 1);
  });
});

test('edita una ubicación existente y conserva sus dimensiones opcionales', async () => {
  const { repositorios } = prepararRepositorios();
  await conRepositorios(repositorios, async () => {
    const creada = respuestaFalsa();
    await crearUbicacion(solicitudCrear({}), creada);

    const editada = respuestaFalsa();
    await editarUbicacion(
      {
        params: { disenoId: 'diseno-1', id: creada.body.id },
        body: {
          nombre: 'Ventilador superior actualizado',
          slotSvgId: 'slot-superior-1',
          categoriaAccesorioId: 'categoria-accesorio',
          categoriaComponenteId: null,
          anchoMaxCm: 12.5,
          altoMaxCm: null,
          profundidadMaxCm: null,
          cantidadMax: 2,
          activo: true,
        },
      },
      editada,
    );

    assert.equal(editada.statusCode, 200);
    assert.equal(editada.body.nombre, 'Ventilador superior actualizado');
    assert.equal(editada.body.anchoMaxCm, 12.5);
    assert.equal(editada.body.cantidadMax, 2);
  });
});

test('desactiva sin borrar y filtra activas del listado predeterminado', async () => {
  const { repositorios, posiciones } = prepararRepositorios();
  await conRepositorios(repositorios, async () => {
    const creada = respuestaFalsa();
    await crearUbicacion(solicitudCrear({}), creada);

    const eliminarRes = respuestaFalsa();
    await desactivarUbicacion(
      {
        params: { disenoId: 'diseno-1', id: creada.body.id },
      },
      eliminarRes,
    );
    assert.equal(eliminarRes.statusCode, 200);
    assert.equal(eliminarRes.body.activo, false);
    assert.equal(posiciones.length, 1);

    const activasRes = respuestaFalsa();
    await listarUbicaciones(
      { params: { disenoId: 'diseno-1' }, query: {} },
      activasRes,
    );
    assert.deepEqual(activasRes.body, []);

    const todasRes = respuestaFalsa();
    await listarUbicaciones(
      {
        params: { disenoId: 'diseno-1' },
        query: { incluirInactivas: 'true' },
      },
      todasRes,
    );
    assert.equal(todasRes.body.length, 1);
  });
});

test('extrae los slots desde el SVG guardado', async () => {
  const { repositorios } = prepararRepositorios();
  await conRepositorios(repositorios, async () => {
    const res = respuestaFalsa();
    await listarSlotsSvg({ params: { disenoId: 'diseno-1' } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.body.slots, ['slot-superior-1', 'slot-superior-2']);
  });
});
