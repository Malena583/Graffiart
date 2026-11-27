import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { Check, ChevronLeft, ChevronRight, RotateCw, ShoppingCart } from "lucide-react";
import { CONFIGURATOR_TEXTS } from "../../constants/CONFIGURATOR";
import { CONFIGURATOR_WIZARD_TEXTS as W } from "../../constants/CONFIGURATOR_WIZARD";
import { ROUTES } from "../../constants/ROUTES";
import { listarOpcionesConfigurador } from "../../services/configuradorOpcionesService";
import { listarMateriales } from "../../services/materialService";
import { validarConfiguracion } from "../../services/gabineteService";
import { useCartStore } from "../../store/cartStore";
import { calcularPrecioConfigurador } from "../../utils/configuradorPrecio";
import { formatPrice } from "../../utils/format";
import { getErrorMessage } from "../../utils/errors";
import {
  crearVistaPrevia,
  VISTAS,
} from "../../utils/svgDiseno";
import { cargarReferenciasPantoneVisuales } from "../../utils/pantoneVisualCatalog";

const totalPasos = W.steps.length;
const cantidadInicial = 1;
const ARRAY_VACIO = [];

const rangoMedio = (minimo, maximo) => {
  const min = Number(minimo);
  const max = Number(maximo);
  if (Number.isFinite(min) && Number.isFinite(max) && min > 0 && max > 0) {
    return (min + max) / 2;
  }
  if (Number.isFinite(min) && min > 0) return min;
  if (Number.isFinite(max) && max > 0) return max;
  return 1;
};

const obtenerMaterialesDisponibles = (materiales) =>
  materiales
    .filter(
      (material) =>
        material.activo &&
        Number(material.stockActual) > 0 &&
        material.costoUnitario != null &&
        material.categoria !== "ACCESORIO",
    )
    .map((material) => ({
      id: material.id,
      nombre: material.nombre,
      stock: Number(material.stockActual),
      precio: Number(material.costoUnitario),
    }));

const ConfiguratorWizard = () => {
  const agregarConfiguracion = useCartStore(
    (state) => state.agregarConfiguracion,
  );
  const [intentoCarga, setIntentoCarga] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [errorCarga, setErrorCarga] = useState("");
  const [datos, setDatos] = useState(null);
  const [paso, setPaso] = useState(1);
  const [vistaActiva, setVistaActiva] = useState("frontal");
  const [seleccion, setSeleccion] = useState({
    disenoId: "",
    tamanoId: "",
    materialIds: [],
    colorId: "",
  });
  const [agregando, setAgregando] = useState(false);
  const [errorAccion, setErrorAccion] = useState("");
  const [exito, setExito] = useState(false);

  useEffect(() => {
    let cancelada = false;

    Promise.all([
      listarOpcionesConfigurador(),
      listarMateriales(),
      Promise.resolve().then(cargarReferenciasPantoneVisuales),
    ])
      .then(([opciones, materiales, referenciasPantone]) => {
        if (
          !opciones ||
          !Array.isArray(opciones.disenos) ||
          !Array.isArray(opciones.tamanos) ||
          !Array.isArray(opciones.colores) ||
          !Array.isArray(materiales)
        ) {
          throw new Error(W.invalidResponse);
        }
        if (cancelada) return;
        setDatos({ opciones, materiales, referenciasPantone });
      })
      .catch((error) => {
        if (!cancelada) {
          setDatos(null);
          setErrorCarga(getErrorMessage(error, W.loadError));
        }
      })
      .finally(() => {
        if (!cancelada) setCargando(false);
      });

    return () => {
      cancelada = true;
    };
  }, [intentoCarga]);

  const disenos = datos?.opciones.disenos ?? ARRAY_VACIO;
  const tamanos = datos?.opciones.tamanos ?? ARRAY_VACIO;
  const colores = datos?.opciones.colores ?? ARRAY_VACIO;
  const materialesDisponibles = useMemo(
    () => obtenerMaterialesDisponibles(datos?.materiales ?? []),
    [datos?.materiales],
  );
  const pantonePorCodigo = useMemo(
    () =>
      new Map(
        (datos?.referenciasPantone ?? []).map((referencia) => [
          referencia.codigoPantone,
          referencia,
        ]),
      ),
    [datos?.referenciasPantone],
  );
  const disenosConVista = useMemo(
    () =>
      disenos.map((diseno) => ({
        ...diseno,
        vistaPrevia: crearVistaPrevia(diseno.svg, "frontal"),
      })),
    [disenos],
  );
  const disenoSeleccionado =
    disenos.find((diseno) => diseno.id === seleccion.disenoId) ?? null;
  const tamanosCompatibles = useMemo(() => {
    if (!disenoSeleccionado) return [];
    const codigos = new Set(disenoSeleccionado.tamanoCodigos ?? []);
    return tamanos.filter((tamano) => codigos.has(tamano.codigo));
  }, [disenoSeleccionado, tamanos]);
  const tamanoSeleccionado =
    tamanosCompatibles.find((tamano) => tamano.codigo === seleccion.tamanoId) ??
    null;
  const materialesSeleccionados = seleccion.materialIds
    .map((id) => materialesDisponibles.find((material) => material.id === id))
    .filter(Boolean);
  const colorSeleccionado =
    colores.find((color) => color.id === seleccion.colorId) ?? null;
  const pantoneSeleccionado = colorSeleccionado
    ? pantonePorCodigo.get(colorSeleccionado.codigoPantone) ?? null
    : null;
  const codigosPantoneSinMuestra = useMemo(
    () =>
      [
        ...new Set(
          colores
            .filter(
              (color) => !pantonePorCodigo.has(color.codigoPantone),
            )
            .map((color) => color.codigoPantone),
        ),
      ],
    [colores, pantonePorCodigo],
  );
  const total = calcularPrecioConfigurador({
    tamanos: tamanoSeleccionado
      ? [{ precio: Number(tamanoSeleccionado.precioBase) }]
      : [],
    materiales: materialesSeleccionados,
    accesorios: [],
    cantidad: cantidadInicial,
  });
  const vistaPrevia = useMemo(
    () =>
      disenoSeleccionado
        ? crearVistaPrevia(disenoSeleccionado.svg, vistaActiva, {
            colorHex: pantoneSeleccionado?.hex,
            preserveAspectRatio: tamanoSeleccionado ? "none" : undefined,
          })
        : "",
    [
      disenoSeleccionado,
      vistaActiva,
      pantoneSeleccionado,
      tamanoSeleccionado,
    ],
  );
  const proporcionVista = useMemo(() => {
    if (!tamanoSeleccionado) return 0.72;
    const ancho = rangoMedio(
      tamanoSeleccionado.anchoMinCm,
      tamanoSeleccionado.anchoMaxCm,
    );
    const alto = rangoMedio(
      tamanoSeleccionado.altoMinCm,
      tamanoSeleccionado.altoMaxCm,
    );
    const profundidad = rangoMedio(
      tamanoSeleccionado.profundidadMinCm,
      tamanoSeleccionado.profundidadMaxCm,
    );
    if (vistaActiva === "superior") return ancho / profundidad;
    if (vistaActiva === "lateral-derecho" || vistaActiva === "lateral-izquierdo") {
      return profundidad / alto;
    }
    return ancho / alto;
  }, [tamanoSeleccionado, vistaActiva]);
  const estiloVista = {
    width: `min(100%, ${Math.min(640, Math.max(240, 480 * proporcionVista))}px)`,
    aspectRatio: String(proporcionVista),
  };
  const medidasSeleccionadas = tamanoSeleccionado
    ? [
        [CONFIGURATOR_TEXTS.width, tamanoSeleccionado.anchoMinCm, tamanoSeleccionado.anchoMaxCm],
        [CONFIGURATOR_TEXTS.height, tamanoSeleccionado.altoMinCm, tamanoSeleccionado.altoMaxCm],
        [CONFIGURATOR_TEXTS.depth, tamanoSeleccionado.profundidadMinCm, tamanoSeleccionado.profundidadMaxCm],
      ]
    : null;
  const pasoCompleto =
    paso === 1
      ? Boolean(disenoSeleccionado)
      : paso === 2
        ? Boolean(tamanoSeleccionado)
        : paso === 3
          ? seleccion.materialIds.length > 0 &&
            materialesSeleccionados.length === seleccion.materialIds.length
          : Boolean(colorSeleccionado && pantoneSeleccionado);
  const puedeAgregar =
    paso === totalPasos &&
    pasoCompleto &&
    !cargando &&
    !agregando &&
    Boolean(disenoSeleccionado && tamanoSeleccionado);

  const limpiarMensajes = () => {
    setErrorAccion("");
    setExito(false);
  };

  const reintentarCarga = () => {
    setDatos(null);
    setErrorCarga("");
    setCargando(true);
    setIntentoCarga((actual) => actual + 1);
  };

  const elegirDiseno = (disenoId) => {
    limpiarMensajes();
    setSeleccion({
      disenoId,
      tamanoId: "",
      materialIds: [],
      colorId: "",
    });
  };

  const elegirTamano = (tamanoId) => {
    limpiarMensajes();
    setSeleccion((actual) => ({ ...actual, tamanoId }));
  };

  const alternarMaterial = (materialId) => {
    limpiarMensajes();
    setSeleccion((actual) => {
      const yaSeleccionado = actual.materialIds.includes(materialId);
      return {
        ...actual,
        materialIds: yaSeleccionado
          ? actual.materialIds.filter((id) => id !== materialId)
          : [...actual.materialIds, materialId],
      };
    });
  };

  const elegirColor = (colorId) => {
    limpiarMensajes();
    setSeleccion((actual) => ({ ...actual, colorId }));
  };

  const avanzar = () => {
    if (!pasoCompleto) return;
    limpiarMensajes();
    setPaso((actual) => Math.min(totalPasos, actual + 1));
  };

  const retroceder = () => {
    limpiarMensajes();
    setPaso((actual) => Math.max(1, actual - 1));
  };

  const agregarAlCarrito = async () => {
    if (!puedeAgregar) return;
    setAgregando(true);
    limpiarMensajes();

    const payload = {
      tamanoId: tamanoSeleccionado.codigo,
      materialIds: seleccion.materialIds,
      accesorioIds: [],
      cantidad: cantidadInicial,
      colorId: colorSeleccionado.id,
      codigoPantone: colorSeleccionado.codigoPantone,
    };

    try {
      const disponibilidad = await validarConfiguracion(payload);
      const precioValidado = Number(disponibilidad.total);
      if (Math.round(precioValidado * 100) !== Math.round(total * 100)) {
        setErrorAccion(
          CONFIGURATOR_TEXTS.priceChanged(
            formatPrice(precioValidado),
            formatPrice(total),
          ),
        );
        return;
      }

      const materialesNombres = materialesSeleccionados.map(
        (material) => material.nombre,
      );
      const resumen = [
        `${W.designLabel}: ${disenoSeleccionado.nombre}`,
        `${CONFIGURATOR_TEXTS.sizeLabel}: ${tamanoSeleccionado.nombre}`,
        ...materialesNombres.map(
          (nombre) => `${CONFIGURATOR_TEXTS.materialLabel}: ${nombre}`,
        ),
        `${CONFIGURATOR_TEXTS.colorLabel}: ${colorSeleccionado.nombre} (${W.pantoneLabel(colorSeleccionado.codigoPantone)})`,
      ].join("\n");
      const configuracion = {
        ...payload,
        tamano: tamanoSeleccionado.codigo,
        tamanoNombre: tamanoSeleccionado.nombre,
        materiales: materialesNombres,
        accesorios: [],
        colorNombre: colorSeleccionado.nombre,
        disenoId: disenoSeleccionado.id,
        disenoNombre: disenoSeleccionado.nombre,
        resumen,
      };

      agregarConfiguracion(
        {
          id: tamanoSeleccionado.codigo,
          nombre: W.customCabinetName(tamanoSeleccionado.nombre),
          tamano: tamanoSeleccionado.codigo,
        },
        configuracion,
        precioValidado,
      );
      setExito(true);
    } catch (error) {
      const noDisponibles = error.response?.data?.noDisponibles
        ?.map((opcion) => `${opcion.nombre}: ${opcion.motivo}`)
        .join(" ");
      setErrorAccion(
        noDisponibles ||
          error.response?.data?.error ||
          getErrorMessage(error, W.addError),
      );
    } finally {
      setAgregando(false);
    }
  };

  const renderizarOpciones = () => {
    if (paso === 1) {
      return (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">{W.designTitle}</h2>
            <p className="mt-1 text-sm text-neutral-500">{W.designHint}</p>
          </div>
          {disenosConVista.length === 0 ? (
            <p className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-500">
              {W.noDesigns}
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {disenosConVista.map((diseno) => {
                const seleccionado = seleccion.disenoId === diseno.id;
                return (
                  <button
                    key={diseno.id}
                    type="button"
                    aria-pressed={seleccionado}
                    onClick={() => elegirDiseno(diseno.id)}
                    className={`overflow-hidden rounded-xl border text-left transition ${
                      seleccionado
                        ? "border-pink-400 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-white text-neutral-900 hover:border-pink-300"
                    }`}
                  >
                    <span className="flex aspect-[4/3] items-center justify-center bg-neutral-100 p-3">
                      {diseno.vistaPrevia ? (
                        <img
                          src={diseno.vistaPrevia}
                          alt={`${W.previewLabel}: ${diseno.nombre}`}
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="px-3 text-center text-xs text-neutral-500">
                          {W.noPreview}
                        </span>
                      )}
                    </span>
                    <span className="flex items-center justify-between gap-2 p-3">
                      <span className="font-medium">{diseno.nombre}</span>
                      {seleccionado && (
                        <Check size={18} aria-label={W.selected} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (paso === 2) {
      return (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">{W.sizeTitle}</h2>
            <p className="mt-1 text-sm text-neutral-500">
              {disenoSeleccionado?.nombre}
            </p>
          </div>
          {tamanosCompatibles.length === 0 ? (
            <p className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-500">
              {W.noCompatibleSizes}
            </p>
          ) : (
            <div className="space-y-3">
              {tamanosCompatibles.map((tamano) => {
                const seleccionado = seleccion.tamanoId === tamano.codigo;
                return (
                  <button
                    key={tamano.codigo}
                    type="button"
                    aria-pressed={seleccionado}
                    onClick={() => elegirTamano(tamano.codigo)}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      seleccionado
                        ? "border-pink-400 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-white text-neutral-900 hover:border-pink-300"
                    }`}
                  >
                    <span className="flex items-start justify-between gap-3">
                      <span>
                        <span className="block font-semibold">{tamano.nombre}</span>
                        <span className="mt-1 block text-sm opacity-75">
                          {CONFIGURATOR_TEXTS.approximateDimensions(
                            tamano.altoMinCm,
                            tamano.altoMaxCm,
                            tamano.anchoMinCm,
                            tamano.anchoMaxCm,
                            tamano.profundidadMinCm,
                            tamano.profundidadMaxCm,
                          )}
                        </span>
                      </span>
                      <span className="shrink-0 text-right">
                        <span className="block text-xs opacity-70">
                          {W.basePrice}
                        </span>
                        <span className="block text-sm font-semibold">
                          {formatPrice(Number(tamano.precioBase))}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    if (paso === 3) {
      return (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">{W.materialTitle}</h2>
            <p className="mt-1 text-sm text-neutral-500">{W.materialHint}</p>
          </div>
          {materialesDisponibles.length === 0 ? (
            <p className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-500">
              {W.noMaterials}
            </p>
          ) : (
            <div className="space-y-3">
              {materialesDisponibles.map((material) => {
                const seleccionado = seleccion.materialIds.includes(material.id);
                return (
                  <button
                    key={material.id}
                    type="button"
                    aria-pressed={seleccionado}
                    onClick={() => alternarMaterial(material.id)}
                    className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                      seleccionado
                        ? "border-pink-400 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-white text-neutral-900 hover:border-pink-300"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="font-medium">{material.nombre}</span>
                      {seleccionado && <Check size={18} aria-hidden="true" />}
                    </span>
                    <span className="mt-1 block text-xs opacity-75">
                      {CONFIGURATOR_TEXTS.availableStock(material.stock)} ·{" "}
                      {formatPrice(material.precio)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {seleccion.materialIds.length > 0 &&
            materialesSeleccionados.length === 0 && (
              <p className="text-sm text-amber-700" role="status">
                {W.selectMaterialRequired}
              </p>
            )}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold text-neutral-900">{W.colorTitle}</h2>
          <p className="mt-1 text-sm text-neutral-500">{W.colorHint}</p>
        </div>
        {codigosPantoneSinMuestra.length > 0 && (
          <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800" role="status">
            {W.missingPantones(codigosPantoneSinMuestra.join(", "))}
          </p>
        )}
        {colores.length === 0 ? (
          <p className="rounded-lg border border-neutral-200 p-4 text-sm text-neutral-500">
            {W.noColors}
          </p>
        ) : (
          <div className="space-y-3">
            {colores.map((color) => {
              const muestra = pantonePorCodigo.get(color.codigoPantone);
              const seleccionado = seleccion.colorId === color.id;
              return (
                <button
                  key={color.id}
                  type="button"
                  disabled={!muestra}
                  aria-pressed={seleccionado}
                  onClick={() => elegirColor(color.id)}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    !muestra
                      ? "cursor-not-allowed border-neutral-200 bg-neutral-100 text-neutral-400"
                      : seleccionado
                        ? "border-pink-400 bg-neutral-900 text-white"
                        : "border-neutral-200 bg-white text-neutral-900 hover:border-pink-300"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span
                      className="h-10 w-10 shrink-0 rounded-full border border-white/20 shadow-sm"
                      style={{
                        backgroundColor: muestra?.hex ?? "transparent",
                      }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2 font-medium">
                        <span>{color.nombre}</span>
                        {seleccionado && <Check size={18} aria-hidden="true" />}
                      </span>
                      <span className="mt-1 block text-xs opacity-75">
                        {W.pantoneLabel(color.codigoPantone)}
                      </span>
                      {!muestra && (
                        <span className="mt-1 block text-xs text-amber-700">
                          {W.noPantoneHex}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-6">
        <Link
          to={ROUTES.home}
          className="mb-4 inline-flex items-center gap-2 text-sm text-neutral-500 transition hover:text-neutral-900"
        >
          <ChevronLeft size={16} aria-hidden="true" />
          {CONFIGURATOR_TEXTS.backHome}
        </Link>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-bold text-neutral-900">{W.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-neutral-500">
              {W.description}
            </p>
          </div>
          <span className="text-sm font-semibold text-neutral-500">
            {W.stepCounter(paso)}
          </span>
        </div>
        <div
          className="mt-5 h-2 overflow-hidden rounded-full bg-neutral-200"
          role="progressbar"
          aria-label={W.progressLabel}
          aria-valuemin={1}
          aria-valuemax={totalPasos}
          aria-valuenow={paso}
        >
          <div
            className="h-full rounded-full bg-neutral-900 transition-all"
            style={{ width: `${(paso / totalPasos) * 100}%` }}
          />
        </div>
        <ol className="mt-3 grid grid-cols-4 gap-2 text-center text-xs text-neutral-500 sm:text-sm">
          {W.steps.map((nombre, index) => (
            <li
              key={nombre}
              aria-current={paso === index + 1 ? "step" : undefined}
              className={
                paso === index + 1
                  ? "font-semibold text-neutral-900"
                  : undefined
              }
            >
              {index + 1}. {nombre}
            </li>
          ))}
        </ol>
      </header>

      {cargando ? (
        <p
          className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500"
          role="status"
        >
          {W.retrying}
        </p>
      ) : errorCarga ? (
        <section
          className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"
          role="alert"
        >
          <p className="text-sm text-red-800">{errorCarga}</p>
          <button
            type="button"
            onClick={reintentarCarga}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white"
          >
            <RotateCw size={16} aria-hidden="true" />
            {W.retry}
          </button>
        </section>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(20rem,0.8fr)]">
          <section className="min-w-0 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-neutral-900">
                {W.previewLabel}
                {disenoSeleccionado ? ` · ${disenoSeleccionado.nombre}` : ""}
              </h2>
              <div className="flex flex-wrap gap-1">
                {VISTAS.map((vista) => (
                  <button
                    key={vista.id}
                    type="button"
                    aria-pressed={vistaActiva === vista.id}
                    onClick={() => setVistaActiva(vista.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition sm:text-sm ${
                      vistaActiva === vista.id
                        ? "bg-neutral-900 text-white"
                        : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                    }`}
                  >
                    {vista.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex min-h-[330px] items-center justify-center overflow-hidden rounded-xl bg-neutral-100 p-4 sm:min-h-[480px]">
              {vistaPrevia ? (
                <div
                  className="flex max-h-[480px] items-center justify-center"
                  style={estiloVista}
                >
                  <img
                    src={vistaPrevia}
                    alt={
                      disenoSeleccionado
                        ? `${W.previewLabel}: ${disenoSeleccionado.nombre} · ${VISTAS.find((vista) => vista.id === vistaActiva)?.label}`
                        : W.noDesignSelected
                    }
                    className="h-full w-full object-fill"
                  />
                </div>
              ) : (
                <p className="max-w-xs text-center text-sm text-neutral-500">
                  {disenoSeleccionado ? W.noPreview : W.noDesignSelected}
                </p>
              )}
            </div>

            <div className="mt-4">
              <h3 className="mb-2 text-sm font-semibold text-neutral-900">
                {W.measures}
              </h3>
              {medidasSeleccionadas ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {medidasSeleccionadas.map(([label, minimo, maximo]) => (
                    <p
                      key={label}
                      className="rounded-lg bg-neutral-100 px-3 py-2 text-xs text-neutral-600 sm:text-sm"
                    >
                      {label}:{" "}
                      <span className="font-semibold text-neutral-900">
                        {W.dimensions(minimo, maximo)}
                      </span>
                    </p>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-neutral-100 px-3 py-2 text-sm text-neutral-500">
                  {W.chooseSizeForMeasures}
                </p>
              )}
            </div>

            {pantoneSeleccionado && (
              <p className="mt-3 text-sm text-neutral-500" role="status">
                {CONFIGURATOR_TEXTS.colorLabel}: {colorSeleccionado.nombre} ·{" "}
                {W.pantoneLabel(colorSeleccionado.codigoPantone)}
              </p>
            )}
          </section>

          <aside className="space-y-4 lg:sticky lg:top-24">
            <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <div className="mb-5 rounded-xl bg-neutral-100 p-4">
                <p className="text-sm text-neutral-500">
                  {CONFIGURATOR_TEXTS.estimatedPrice}
                </p>
                <p className="mt-1 text-2xl font-bold text-neutral-900">
                  {formatPrice(total)}
                </p>
              </div>

              {renderizarOpciones()}

              {errorAccion && (
                <p
                  className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                  role="alert"
                >
                  {errorAccion}
                </p>
              )}
              {exito && (
                <div
                  className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-50 p-3 text-sm text-emerald-800"
                  role="status"
                >
                  <p>{W.added}</p>
                  <Link
                    to={ROUTES.cart}
                    className="mt-2 inline-flex items-center gap-2 font-semibold underline"
                  >
                    <ShoppingCart size={16} aria-hidden="true" />
                    {W.viewCart}
                  </Link>
                </div>
              )}

              <div className="mt-6 flex items-center justify-between gap-3 border-t border-neutral-200 pt-4">
                <button
                  type="button"
                  onClick={retroceder}
                  disabled={paso === 1 || agregando}
                  className="inline-flex items-center gap-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                  {W.previous}
                </button>
                {paso < totalPasos ? (
                  <button
                    type="button"
                    onClick={avanzar}
                    disabled={!pasoCompleto || agregando}
                    className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {W.next}
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={agregarAlCarrito}
                    disabled={!puedeAgregar}
                    className="inline-flex items-center gap-2 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ShoppingCart size={16} aria-hidden="true" />
                    {agregando ? W.adding : W.addToCart}
                  </button>
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
    </main>
  );
};

export default ConfiguratorWizard;
