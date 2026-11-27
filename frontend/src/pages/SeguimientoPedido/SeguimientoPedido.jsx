import { useState } from "react";
import Button from "../../components/Button/Button";
import Feedback from "../../components/Feedback/Feedback";
import MainContainer from "../../components/MainContainer/MainContainer";
import TextField from "../../components/TextField/TextField";
import { LOCALE } from "../../constants/APP";
import { SEGUIMIENTO as M } from "../../constants/SEGUIMIENTO";
import { consultarSeguimiento } from "../../services/pedidoService";
import { formatPrice } from "../../utils/format";
import { getErrorMessage } from "../../utils/errors";

const INITIAL_VALUES = {
  codigoPedido: "",
  codigoSeguimiento: "",
};

const STATUS_STYLES = {
  PENDIENTE: "bg-amber-100 text-amber-900",
  EN_PREPARACION: "bg-blue-100 text-blue-900",
  ENVIADO: "bg-indigo-100 text-indigo-900",
  ENTREGADO: "bg-emerald-100 text-emerald-900",
};

const formatearFecha = (fecha) => {
  const date = new Date(fecha);
  if (!fecha || Number.isNaN(date.getTime())) return M.invalidDate;
  return date.toLocaleString(LOCALE, {
    dateStyle: "long",
    timeStyle: "short",
  });
};

const SeguimientoPedido = () => {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [pedido, setPedido] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setPedido(null);

    const codigoPedido = values.codigoPedido.trim();
    const codigoSeguimiento = values.codigoSeguimiento.trim();
    if (!codigoPedido || !codigoSeguimiento) {
      setError(M.required);
      return;
    }

    setLoading(true);
    try {
      const resultado = await consultarSeguimiento(
        codigoPedido,
        codigoSeguimiento,
      );
      setPedido(resultado);
    } catch (requestError) {
      if ([400, 404].includes(requestError.response?.status)) {
        setError(M.notFound);
      } else {
        setError(getErrorMessage(requestError, M.loadError));
      }
    } finally {
      setLoading(false);
    }
  };

  const statusLabel =
    M.orderStates[pedido?.estado] ?? pedido?.estado ?? M.unknownStatus;
  const details = Array.isArray(pedido?.detalles) ? pedido.detalles : [];

  return (
    <MainContainer title={M.title} subtitle={M.subtitle} width="md">
      <section className="rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <TextField
            id={M.fields.codigoPedido.name}
            value={values.codigoPedido}
            onChange={handleChange}
            autoComplete="off"
            required
            {...M.fields.codigoPedido}
          />
          <TextField
            id={M.fields.codigoSeguimiento.name}
            value={values.codigoSeguimiento}
            onChange={handleChange}
            autoComplete="off"
            spellCheck={false}
            required
            {...M.fields.codigoSeguimiento}
          />
          {error && <Feedback type="error">{error}</Feedback>}
          <Button
            type="submit"
            variant="compact"
            disabled={loading}
          >
            {loading ? M.loading : M.submit}
          </Button>
        </form>
      </section>

      {pedido && (
        <section
          aria-live="polite"
          className="space-y-5 rounded-xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <h2 className="text-lg font-semibold text-neutral-900">
              {M.orderTitle}
            </h2>
            <span
              className={`rounded-full px-3 py-1 text-sm font-semibold ${
                STATUS_STYLES[pedido.estado] ?? "bg-neutral-100 text-neutral-800"
              }`}
            >
              {statusLabel}
            </span>
          </div>

          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-neutral-500">{M.orderCode}</dt>
              <dd className="mt-1 break-all font-medium text-neutral-900">
                {pedido.codigoPedido}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500">{M.orderDate}</dt>
              <dd className="mt-1 font-medium text-neutral-900">
                {formatearFecha(pedido.createdAt)}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-neutral-500">{M.total}</dt>
              <dd className="mt-1 text-lg font-semibold text-neutral-900">
                {formatPrice(pedido.total)}
              </dd>
            </div>
          </dl>

          <div className="border-t border-neutral-200 pt-4">
            <h3 className="mb-3 font-semibold text-neutral-900">{M.items}</h3>
            {details.length === 0 ? (
              <p className="text-sm text-neutral-500">{M.emptyItems}</p>
            ) : (
              <ul className="space-y-3">
                {details.map((detail, index) => (
                  <li
                    key={detail.id ?? `${detail.nombreArticulo}-${index}`}
                    className="rounded-lg border border-neutral-200 p-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="font-medium text-neutral-900">
                        {detail.nombreArticulo}
                      </p>
                      <p className="font-semibold text-neutral-900">
                        {formatPrice(detail.subtotal)}
                      </p>
                    </div>
                    <p className="mt-1 text-sm text-neutral-500">
                      {M.itemQuantity(detail.cantidad)} ·{" "}
                      {M.itemUnitPrice(formatPrice(detail.precioUnitario))}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}
    </MainContainer>
  );
};

export default SeguimientoPedido;
