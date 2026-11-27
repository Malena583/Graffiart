import { useCallback, useState } from "react";
import { useNavigate, useParams } from "react-router";
import Button from "../../components/Button/Button";
import ConfirmDialog from "../../components/ConfirmDialog/ConfirmDialog";
import Feedback from "../../components/Feedback/Feedback";
import { EstadoBadge } from "../../components/TecnicoPedidos/TecnicoPedidosTable";
import useFetch from "../../hooks/useFetch";
import {
  marcarPedidoEnviado,
  marcarPedidoEntregado,
  obtenerPedidoTecnico,
} from "../../services/pedidoTecnicoService";
import { getErrorMessage } from "../../utils/errors";

const Valor = ({ etiqueta, valor }) => (
  <div>
    <dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">{etiqueta}</dt>
    <dd className="mt-1 text-sm text-neutral-900">{valor || "No informado"}</dd>
  </div>
);

const Configuracion = ({ configuracion }) => {
  if (!configuracion) return <p className="text-sm text-neutral-500">Sin configuración personalizada.</p>;

  return (
    <dl className="grid gap-3 sm:grid-cols-2">
      <Valor etiqueta="Tamaño" valor={configuracion.tamanoNombre || configuracion.tamano} />
      <Valor
        etiqueta="Color"
        valor={
          configuracion.codigoPantone
            ? `${configuracion.colorNombre || "Sin nombre"} · Pantone Solid Coated ${configuracion.codigoPantone}`
            : configuracion.colorNombre
              ? `${configuracion.colorNombre} · Referencia histórica sin Pantone`
              : configuracion.colorHex
                ? "Color registrado históricamente; no es una referencia Pantone"
                : "Sin color informado"
        }
      />
      {configuracion.resumen && <Valor etiqueta="Resumen" valor={configuracion.resumen} />}
      {configuracion.materiales && (
        <Valor
          etiqueta="Materiales"
          valor={(configuracion.materiales || []).map((item) => item.nombre || item).join(", ")}
        />
      )}
      {configuracion.accesorios && (
        <Valor
          etiqueta="Accesorios"
          valor={(configuracion.accesorios || []).map((item) => item.nombre || item).join(", ")}
        />
      )}
    </dl>
  );
};

const TecnicoPedidoDetalle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [confirmacion, setConfirmacion] = useState(null);
  const [accionError, setAccionError] = useState("");
  const [accionMensaje, setAccionMensaje] = useState("");
  const [procesando, setProcesando] = useState(false);
  const fetchPedido = useCallback(() => obtenerPedidoTecnico(id), [id]);
  const { data: pedido, error, loading, reload } = useFetch(
    `tecnico-pedido-${id}`,
    fetchPedido,
    "No se pudo cargar el detalle del pedido."
  );

  const ejecutarTransicion = async () => {
    if (!pedido || procesando) return;
    setProcesando(true);
    setAccionError("");
    setAccionMensaje("");

    try {
      const respuesta =
        pedido.estado === "EN_PREPARACION"
          ? await marcarPedidoEnviado(pedido.id)
          : await marcarPedidoEntregado(pedido.id);
      setAccionMensaje(respuesta?.mensaje || "Estado actualizado correctamente.");
      setConfirmacion(null);
      reload();
    } catch (err) {
      setAccionError(getErrorMessage(err, "No se pudo actualizar el estado del pedido."));
    } finally {
      setProcesando(false);
    }
  };

  if (loading) return <p className="m-6 rounded-xl bg-white p-6 text-sm text-neutral-500">Cargando detalle...</p>;
  if (error) return <div className="p-6"><Feedback type="error">{error}</Feedback></div>;
  if (!pedido) return null;

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <button type="button" onClick={() => navigate(-1)} className="cursor-pointer text-sm text-neutral-500 hover:text-neutral-900">
            ← Volver
          </button>
          <h1 className="mt-2 text-2xl font-semibold text-neutral-900">Pedido {pedido.codigoPedido}</h1>
        </div>
        <EstadoBadge estado={pedido.estado} />
      </header>

      {accionError && <Feedback type="error">{accionError}</Feedback>}
      {accionMensaje && <Feedback type="success">{accionMensaje}</Feedback>}

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900">Datos del cliente y envío</h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Valor etiqueta="Nombre" valor={pedido.clienteNombre} />
          <Valor etiqueta="Email" valor={pedido.clienteEmail} />
          <Valor etiqueta="Teléfono" valor={pedido.clienteTelefono} />
          <Valor etiqueta="Dirección" valor={pedido.direccionEnvio} />
          <Valor etiqueta="Localidad" valor={pedido.localidad} />
          <Valor etiqueta="Provincia" valor={pedido.provincia} />
          <Valor etiqueta="Código postal" valor={pedido.codigoPostal} />
          <Valor etiqueta="Fecha" valor={pedido.createdAt ? new Date(pedido.createdAt).toLocaleString("es-AR") : null} />
        </dl>
      </section>

      <section className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-neutral-900">Artículos</h2>
        {pedido.detalles?.length ? (
          <div className="space-y-4">
            {pedido.detalles.map((detalle) => (
              <article key={detalle.id} className="rounded-xl border border-neutral-200 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold uppercase text-neutral-500">{detalle.tipo}</span>
                    <h3 className="font-semibold text-neutral-900">{detalle.nombreArticulo}</h3>
                    <p className="text-sm text-neutral-500">Cantidad: {detalle.cantidad}</p>
                  </div>
                  {detalle.tipo === "GABINETE" && detalle.gabinete && (
                    <dl className="grid gap-2 text-sm text-neutral-700 sm:grid-cols-2">
                      <Valor etiqueta="Marca" valor={detalle.gabinete.marca} />
                      <Valor etiqueta="Formato" valor={detalle.gabinete.formato} />
                      <Valor etiqueta="Material" valor={detalle.gabinete.materialChasis} />
                      <Valor etiqueta="Tamaño" valor={detalle.gabinete.tamano} />
                    </dl>
                  )}
                </div>
                {detalle.tipo === "PERSONALIZADO" && (
                  <div className="mt-4 border-t border-neutral-100 pt-4">
                    <Configuracion configuracion={detalle.configuracion} />
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <p className="text-sm text-neutral-500">Este pedido no tiene artículos.</p>
        )}
      </section>

      {(pedido.estado === "EN_PREPARACION" || pedido.estado === "ENVIADO") && (
        <div className="flex justify-end">
          <Button
            variant="compact"
            disabled={procesando}
            onClick={() => setConfirmacion(pedido.estado)}
          >
            {pedido.estado === "EN_PREPARACION" ? "Marcar como enviado" : "Marcar como entregado"}
          </Button>
        </div>
      )}

      {confirmacion && (
        <ConfirmDialog
          title={confirmacion === "EN_PREPARACION" ? "Confirmar envío" : "Confirmar entrega"}
          confirmLabel={confirmacion === "EN_PREPARACION" ? "Marcar enviado" : "Marcar entregado"}
          onConfirm={ejecutarTransicion}
          onCancel={() => !procesando && setConfirmacion(null)}
          loading={procesando}
        >
          {confirmacion === "EN_PREPARACION"
            ? `¿Confirmás que el pedido ${pedido.codigoPedido} fue enviado?`
            : `¿Confirmás que el pedido ${pedido.codigoPedido} fue entregado?`}
        </ConfirmDialog>
      )}
    </div>
  );
};

export default TecnicoPedidoDetalle;
