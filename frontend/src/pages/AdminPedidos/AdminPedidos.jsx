import { useState } from "react";
import Button from "../../components/Button/Button";
import DataTable from "../../components/DataTable/DataTable";
import Feedback from "../../components/Feedback/Feedback";
import Modal from "../../components/Modal/Modal";

import { ESTADO_PEDIDO_LABELS } from "../../constants/DASHBOARD";
import useFetch from "../../hooks/useFetch";
import {
  asignarTecnicoPedido,
  desasignarTecnicoPedido,
  listarPedidos,
  listarTecnicosDisponibles,
} from "../../services/pedidoService";
import { getErrorMessage } from "../../utils/errors";
import { formatPrice } from "../../utils/format";

// Mismo criterio que el backend: un pedido entregado ya no se toca y conserva
// su técnico como historial.
const ESTADOS_SIN_ASIGNACION = ["ENTREGADO"];

// Solo se puede desasignar mientras el pedido está en preparación.
const ESTADO_DESASIGNABLE = "EN_PREPARACION";

const SIN_ASIGNAR = "Sin asignar";

const nombreTecnico = (tecnico) => `${tecnico.nombre} ${tecnico.apellido}`;

// El estado cambia al asignar/desasignar; el avance posterior lo hace el técnico.
const EstadoBadge = ({ estado }) => (
  <span className="rounded-full bg-neutral-100 px-2 py-1 text-xs font-semibold text-neutral-700">
    {ESTADO_PEDIDO_LABELS[estado] ?? estado}
  </span>
);

const AdminPedidos = () => {
  const [asignando, setAsignando] = useState(null);
  const [errorAccion, setErrorAccion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [pedidoDetalle, setPedidoDetalle] = useState(null);

  const { data, error, loading, reload } = useFetch(
    "pedidos",
    listarPedidos,
    "No se pudieron cargar los pedidos."
  );

  const {
    data: tecnicosData,
    error: tecnicosError,
    reload: reloadTecnicos,
  } = useFetch(
    "pedidos-tecnicos-disponibles",
    listarTecnicosDisponibles,
    "No se pudieron cargar los técnicos disponibles."
  );

  const pedidos = Array.isArray(data) ? data : [];
  const tecnicos = Array.isArray(tecnicosData) ? tecnicosData : [];

  // Ejecuta una acción sobre el técnico de un pedido y refresca la lista.
  // La validación real está en el backend; si la rechaza, se muestra su mensaje.
  const ejecutarAccion = async (pedido, accion, mensajeOk, mensajeError) => {
    setAsignando(pedido.id);
    setErrorAccion("");
    setMensaje("");

    try {
      await accion();
      setMensaje(mensajeOk);
    } catch (err) {
      setErrorAccion(getErrorMessage(err, mensajeError));
    } finally {
      // Se recarga siempre: si el backend rechazó el cambio, el selector
      // vuelve a mostrar el técnico real del pedido.
      reload();
      reloadTecnicos();
      setAsignando(null);
    }
  };

  // Un valor vacío significa "Sin asignar": se desasigna el técnico.
  const cambiarTecnico = (pedido, tecnicoId) => {
    if (tecnicoId === (pedido.tecnicoId ?? "")) return;

    if (!tecnicoId) {
      return ejecutarAccion(
        pedido,
        () => desasignarTecnicoPedido(pedido.id),
        `Técnico desasignado del pedido ${pedido.codigoPedido}. Volvió a Pendiente.`,
        "No se pudo desasignar el técnico del pedido."
      );
    }

    return ejecutarAccion(
      pedido,
      () => asignarTecnicoPedido(pedido.id, tecnicoId),
      `Técnico asignado al pedido ${pedido.codigoPedido}.`,
      "No se pudo asignar el técnico al pedido."
    );
  };

  const columns = [
    {
      header: "Pedido",
      render: (p) => (
        <div>
          <p className="font-semibold text-neutral-900">{p.codigoPedido}</p>
          <p className="text-xs text-neutral-500">
            {p.createdAt
              ? new Date(p.createdAt).toLocaleDateString("es-AR")
              : "Sin fecha"}
          </p>
        </div>
      ),
    },
    {
      header: "Cliente",
      render: (p) => (
        <div>
          <p className="font-medium">{p.clienteNombre}</p>
          <p className="text-xs text-neutral-500">{p.clienteEmail}</p>
        </div>
      ),
    },
    {
      header: "Artículos",
      render: (p) => (
        <div className="min-w-44 space-y-1">
          {(p.detalles || []).map((detalle) => (
            <p key={detalle.id}>
              {detalle.cantidad} × {detalle.nombreArticulo}
            </p>
          ))}
        </div>
      ),
    },
    {
      header: "Total",
      render: (p) => formatPrice(Number(p.total)),
    },
    {
      header: "Pago",
      render: (p) => (
        <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">
          {p.estadoPago}
        </span>
      ),
    },
    {
      header: "Estado",
      render: (p) => <EstadoBadge estado={p.estado} />,
    },
    {
      header: "Técnico",
      render: (p) => {
        // Si el técnico asignado fue desactivado, no figura entre los
        // disponibles: se agrega su opción para que el selector lo muestre.
        const actualFueraDeLista =
          p.tecnico && !tecnicos.some((t) => t.id === p.tecnico.id);

        return (
          <select
            value={p.tecnicoId ?? ""}
            disabled={
              asignando === p.id || ESTADOS_SIN_ASIGNACION.includes(p.estado)
            }
            onChange={(event) => cambiarTecnico(p, event.target.value)}
            className="min-w-40 rounded-lg border border-neutral-300 bg-white px-2 py-2 text-xs disabled:opacity-60"
            aria-label={`Técnico del pedido ${p.codigoPedido}`}
          >
            <option
              value=""
              disabled={!(p.tecnicoId && p.estado === ESTADO_DESASIGNABLE)}
            >
              {SIN_ASIGNAR}
            </option>
            {actualFueraDeLista && (
              <option value={p.tecnico.id}>
                {nombreTecnico(p.tecnico)} (inactivo)
              </option>
            )}
            {tecnicos.map((tecnico) => {
              // Informativo: el backend vuelve a validarlo al asignar.
              const ocupado =
                tecnico.pedidoActivoId && tecnico.pedidoActivoId !== p.id;

              return (
                <option
                  key={tecnico.id}
                  value={tecnico.id}
                  disabled={Boolean(ocupado)}
                >
                  {nombreTecnico(tecnico)}
                  {ocupado ? " (con pedido activo)" : ""}
                </option>
              );
            })}
          </select>
        );
      },
    },
    {
      header: "Acciones",
      render: (p) => (
        <Button variant="compact" onClick={() => setPedidoDetalle(p)}>
          Ver detalle
        </Button>
      ),
    },
  ];

  return (
    <div className="w-full space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-xl font-semibold text-neutral-900">Pedidos</h1>
        <p className="mt-1 text-sm text-neutral-500">
          Consultá las compras y asigná, reasigná o quitá el técnico responsable. Al asignar un técnico, el pedido pasa a En preparación.
        </p>
      </header>

      {error && <Feedback type="error">{error}</Feedback>}
      {tecnicosError && <Feedback type="error">{tecnicosError}</Feedback>}
      {errorAccion && <Feedback type="error">{errorAccion}</Feedback>}
      {mensaje && <Feedback type="success">{mensaje}</Feedback>}

      <DataTable
        columns={columns}
        rows={pedidos}
        empty={loading ? "Cargando pedidos..." : "Todavía no hay pedidos."}
      />

      <div className="flex justify-end">
        <Button variant="compact" onClick={reload}>
          Actualizar lista
        </Button>
      </div>

      {pedidoDetalle && (
        <Modal
          title={`Pedido ${pedidoDetalle.codigoPedido}`}
          onClose={() => setPedidoDetalle(null)}
          size="lg"
        >
          <div className="space-y-6 text-sm">
            <section>
              <h3 className="mb-2 font-semibold text-neutral-900">
                Estado y técnico
              </h3>
              <p className="flex items-center gap-2">
                Estado: <EstadoBadge estado={pedidoDetalle.estado} />
              </p>
              <p>
                Técnico asignado:{" "}
                {pedidoDetalle.tecnico
                  ? nombreTecnico(pedidoDetalle.tecnico)
                  : SIN_ASIGNAR}
              </p>
            </section>

            <section>
              <h3 className="mb-2 font-semibold text-neutral-900">
                Datos del cliente
              </h3>
              <p>Nombre: {pedidoDetalle.clienteNombre}</p>
              <p>Email: {pedidoDetalle.clienteEmail}</p>
              <p>Teléfono: {pedidoDetalle.clienteTelefono}</p>
            </section>

            <section>
              <h3 className="mb-2 font-semibold text-neutral-900">
                Dirección de envío
              </h3>
              <p>{pedidoDetalle.direccionEnvio}</p>
              <p>
                {pedidoDetalle.localidad}, {pedidoDetalle.provincia}
              </p>
              <p>Código postal: {pedidoDetalle.codigoPostal}</p>
            </section>

            <section>
              <h3 className="mb-2 font-semibold text-neutral-900">
                Artículos comprados
              </h3>
              <div className="space-y-3">
                {(pedidoDetalle.detalles || []).map((detalle) => (
                  <div
                    key={detalle.id}
                    className="rounded-lg border border-neutral-200 p-3"
                  >
                    <p className="font-medium text-neutral-900">
                      {detalle.nombreArticulo}
                    </p>
                    <p>Cantidad: {detalle.cantidad}</p>
                    <p>
                      Precio unitario:{" "}
                      {formatPrice(Number(detalle.precioUnitario))}
                    </p>
                    <p>Subtotal: {formatPrice(Number(detalle.subtotal))}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-1 border-t border-neutral-200 pt-4">
              <p>Subtotal: {formatPrice(Number(pedidoDetalle.subtotal))}</p>
              <p>Envío: {formatPrice(Number(pedidoDetalle.costoEnvio))}</p>
              <p>Pago: {pedidoDetalle.estadoPago}</p>
              <p>Método: {pedidoDetalle.metodoPago}</p>
              <p className="text-base font-bold text-neutral-900">
                Total: {formatPrice(Number(pedidoDetalle.total))}
              </p>
            </section>

            <div className="flex justify-end">
              <Button
                variant="secondary"
                onClick={() => setPedidoDetalle(null)}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminPedidos;