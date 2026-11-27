import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { Box, Boxes, Clock, Package, ShoppingCart } from "lucide-react";
import Button from "../../components/Button/Button";
import DashboardSection from "../../components/DashboardSection/DashboardSection";
import { ACCESORIO_CATEGORIA } from "../../constants/ACCESORIOS";
import { LOCALE } from "../../constants/APP";
import {
  DASHBOARD,
  DIAS_ENTREGA_ESTIMADA,
  ESTADOS_PEDIDO_EN_PROCESO,
  ESTADOS_PEDIDO_FINALES,
  ESTADO_PEDIDO_LABELS,
  MS_POR_DIA,
} from "../../constants/DASHBOARD";
import { MESSAGES } from "../../constants/MESSAGES";
import { ROUTES } from "../../constants/ROUTES";
import useFetch from "../../hooks/useFetch";
import { listarMateriales } from "../../services/materialService";
import { listarPedidos } from "../../services/pedidoService";
import { listarProductos } from "../../services/productoService";

const A = MESSAGES.admin;
const D = DASHBOARD;
const C = D.columns;

// Estilos compartidos por las tarjetas del Dashboard
const ICON_TILE_CLASSES =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-900 text-white";
const ORDER_ROW_CLASSES =
  "flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3 transition hover:bg-neutral-50";
const ORDER_LIST_CLASSES = "max-h-96 space-y-3 overflow-y-auto pr-1";
const STOCK_LIST_CLASSES =
  "grid max-h-[28rem] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3";
const STATUS_BADGE_CLASSES =
  "rounded-full bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-700";
const DELAY_BADGE_CLASSES =
  "rounded-full bg-red-100 px-2 py-1 text-xs font-semibold text-red-700";

// Fecha estimada = fecha de creación + plazo provisional (días corridos).
// Devuelve null si el pedido no tiene fecha de creación.
const getFechaEstimada = (pedido) =>
  pedido.createdAt
    ? new Date(
        new Date(pedido.createdAt).getTime() +
          DIAS_ENTREGA_ESTIMADA * MS_POR_DIA,
      )
    : null;

const formatFecha = (fecha) => fecha.toLocaleDateString(LOCALE);

// Stock igual o inferior al mínimo configurado
const tieneStockBajo = (item) =>
  Number(item.stockActual) <= Number(item.stockMinimo);

// Tarjeta de un pedido (la usan "en proceso" y "con tardanza")
// Props:
//   pedido: el pedido con sus detalles
//   icon: ícono que se muestra en el recuadro
//   badge: etiqueta que se muestra a la derecha, junto al botón
//   extra: línea adicional opcional bajo los productos
//   onView: qué hacer al tocar el botón
const PedidoItem = ({ pedido, icon: Icon, badge, extra, onView }) => {
  const productos = (pedido.detalles || [])
    .map((detalle) => `${detalle.cantidad} × ${detalle.nombreArticulo}`)
    .join(", ");

  return (
    <li className={ORDER_ROW_CLASSES}>
      <span className={ICON_TILE_CLASSES}>
        <Icon size={18} aria-hidden="true" />
      </span>

      <div className="min-w-44 flex-1">
        <p className="font-semibold text-neutral-900">{pedido.codigoPedido}</p>
        <p className="text-xs text-neutral-500">
          {pedido.createdAt
            ? formatFecha(new Date(pedido.createdAt))
            : D.noDate}
        </p>
        <p className="mt-1 truncate text-xs text-neutral-700" title={productos}>
          {productos}
        </p>
        {extra}
      </div>

      <div className="flex items-center gap-3">
        {badge}
        <Button variant="secondary" onClick={onView}>
          {D.viewInOrders}
        </Button>
      </div>
    </li>
  );
};

// Tarjeta de un producto, material o accesorio con stock bajo
const StockItem = ({ item }) => {
  const Icon = item.icono;
  const unidad = item.unidad ? ` ${item.unidad}` : "";

  return (
    <li className="rounded-xl border border-neutral-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <span className={ICON_TILE_CLASSES}>
          <Icon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p
            className="truncate font-semibold text-neutral-900"
            title={item.nombre}
          >
            {item.nombre}
          </p>
          <p className="text-xs text-neutral-500">{item.tipo}</p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-neutral-50 p-2">
          <p className="text-xs text-neutral-500">{C.currentStock}</p>
          <p className="text-sm font-semibold text-red-700">
            {item.stockActual}
            {unidad}
          </p>
        </div>
        <div className="rounded-lg bg-neutral-50 p-2">
          <p className="text-xs text-neutral-500">{C.minStock}</p>
          <p className="text-sm font-semibold text-neutral-900">
            {item.stockMinimo}
            {unidad}
          </p>
        </div>
      </div>
    </li>
  );
};

const Admin = () => {
  const navigate = useNavigate();

  // Momento en que se abre el Dashboard: referencia para detectar atrasos
  const [ahora] = useState(() => Date.now());

  const {
    data: pedidosData,
    loading: pedidosLoading,
    error: pedidosError,
  } = useFetch("dashboard-pedidos", listarPedidos, D.messages.ordersLoadError);

  const {
    data: productosData,
    loading: productosLoading,
    error: productosError,
  } = useFetch(
    "dashboard-productos",
    listarProductos,
    D.messages.productsLoadError,
  );

  const {
    data: materialesData,
    loading: materialesLoading,
    error: materialesError,
  } = useFetch(
    "dashboard-materiales",
    listarMateriales,
    D.messages.materialsLoadError,
  );

  // A. Pedidos en proceso
  const pedidosEnProceso = useMemo(() => {
    const pedidos = Array.isArray(pedidosData) ? pedidosData : [];
    return pedidos.filter((pedido) =>
      ESTADOS_PEDIDO_EN_PROCESO.includes(pedido.estado),
    );
  }, [pedidosData]);

  // B. Pedidos atrasados: superaron la fecha estimada y no están en un estado
  // final (ENTREGADO o CANCELADO). Los PENDIENTE sí pueden estar atrasados.
  const pedidosAtrasados = useMemo(() => {
    const pedidos = Array.isArray(pedidosData) ? pedidosData : [];
    return pedidos
      .filter((pedido) => !ESTADOS_PEDIDO_FINALES.includes(pedido.estado))
      .map((pedido) => ({ ...pedido, fechaEstimada: getFechaEstimada(pedido) }))
      .filter(
        (pedido) =>
          pedido.fechaEstimada && ahora > pedido.fechaEstimada.getTime(),
      )
      .map((pedido) => ({
        ...pedido,
        diasAtraso: Math.floor(
          (ahora - pedido.fechaEstimada.getTime()) / MS_POR_DIA,
        ),
      }))
      .sort((a, b) => a.fechaEstimada - b.fechaEstimada);
  }, [pedidosData, ahora]);

  // C. Stock bajo: productos (gabinetes) por un lado, y materiales y
  // accesorios (misma tabla, distinguidos por su categoría) por el otro.
  const articulosStockBajo = useMemo(() => {
    const productos = Array.isArray(productosData) ? productosData : [];
    const materiales = Array.isArray(materialesData) ? materialesData : [];

    const productosBajos = productos
      .filter((producto) => producto.activo && tieneStockBajo(producto))
      .map((producto) => ({
        id: `producto-${producto.id}`,
        tipo: D.stockTypes.product,
        icono: Package,
        nombre: producto.nombre,
        stockActual: producto.stockActual,
        stockMinimo: producto.stockMinimo,
        unidad: null,
      }));

    const materialesBajos = materiales
      .filter((material) => material.activo && tieneStockBajo(material))
      .map((material) => {
        const esAccesorio = material.categoria === ACCESORIO_CATEGORIA;
        return {
          id: `material-${material.id}`,
          tipo: esAccesorio ? D.stockTypes.accessory : D.stockTypes.material,
          icono: esAccesorio ? Boxes : Box,
          nombre: material.nombre,
          stockActual: material.stockActual,
          stockMinimo: material.stockMinimo,
          unidad: material.unidadMedida,
        };
      });

    return [...productosBajos, ...materialesBajos];
  }, [productosData, materialesData]);

  const stockLoading = productosLoading || materialesLoading;
  const stockError = productosError || materialesError;

  // El detalle completo del pedido ya existe en la sección Pedidos
  const irAPedidos = () => navigate(ROUTES.adminOrders);

  const estadoBadge = (pedido) => (
    <span className={STATUS_BADGE_CLASSES}>
      {ESTADO_PEDIDO_LABELS[pedido.estado] ?? pedido.estado}
    </span>
  );

  return (
    <div className="w-full space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-xl font-semibold text-neutral-900">
          {A.title}
        </h1>
        <p className="mt-1 text-sm text-neutral-500">
          {A.subtitle}
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <DashboardSection
          title={D.sections.inProcess.title}
          description={D.sections.inProcess.description}
          count={pedidosEnProceso.length}
          loading={pedidosLoading}
          error={pedidosError}
          emptyText={D.sections.inProcess.empty}
        >
          <ul className={ORDER_LIST_CLASSES}>
            {pedidosEnProceso.map((pedido) => (
              <PedidoItem
                key={pedido.id}
                pedido={pedido}
                icon={ShoppingCart}
                badge={estadoBadge(pedido)}
                onView={irAPedidos}
              />
            ))}
          </ul>
        </DashboardSection>

        <DashboardSection
          title={D.sections.delayed.title}
          description={D.sections.delayed.description(DIAS_ENTREGA_ESTIMADA)}
          count={pedidosAtrasados.length}
          loading={pedidosLoading}
          error={pedidosError}
          emptyText={D.sections.delayed.empty}
        >
          <ul className={ORDER_LIST_CLASSES}>
            {pedidosAtrasados.map((pedido) => (
              <PedidoItem
                key={pedido.id}
                pedido={pedido}
                icon={Clock}
                badge={
                  <div className="flex flex-col items-end gap-1">
                    {estadoBadge(pedido)}
                    <span className={DELAY_BADGE_CLASSES}>
                      {pedido.diasAtraso < 1
                        ? D.delayLessThanOneDay
                        : D.delayDays(pedido.diasAtraso)}
                    </span>
                  </div>
                }
                extra={
                  <p className="text-xs text-neutral-500">
                    {C.estimatedDate}: {formatFecha(pedido.fechaEstimada)}
                  </p>
                }
                onView={irAPedidos}
              />
            ))}
          </ul>
        </DashboardSection>
      </div>

      <DashboardSection
        title={D.sections.lowStock.title}
        description={D.sections.lowStock.description}
        count={articulosStockBajo.length}
        loading={stockLoading}
        error={stockError}
        emptyText={D.sections.lowStock.empty}
      >
        <ul className={STOCK_LIST_CLASSES}>
          {articulosStockBajo.map((item) => (
            <StockItem key={item.id} item={item} />
          ))}
        </ul>
      </DashboardSection>
    </div>
  );
};

export default Admin;
