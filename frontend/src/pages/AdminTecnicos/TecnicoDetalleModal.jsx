import Button from "../../components/Button/Button";
import Modal from "../../components/Modal/Modal";
import { LOCALE } from "../../constants/APP";
import { TECNICO_FORM } from "../../constants/TECNICOS";

const D = TECNICO_FORM.detail;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(LOCALE, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      })
    : "—";

// Ventana de solo lectura con los datos de un técnico.
// Props:
//   tecnico: datos del técnico a mostrar
//   onClose: cierra la ventana
const TecnicoDetalleModal = ({ tecnico, onClose }) => {
  const rows = [
    [D.name, `${tecnico.nombre} ${tecnico.apellido}`],
    [D.email, tecnico.email],
    [D.phone, tecnico.telefono || TECNICO_FORM.noPhone],
    [D.role, D.roleValue],
    [
      D.status,
      tecnico.activo ? TECNICO_FORM.statusActive : TECNICO_FORM.statusInactive,
    ],
    [D.registered, formatDate(tecnico.fechaRegistro)],
  ];

  return (
    <Modal title={TECNICO_FORM.detailTitle} onClose={onClose} size="md">
      <div className="space-y-5">
        <dl className="divide-y divide-neutral-100 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-2">
              <dt className="font-semibold text-neutral-700">{label}</dt>
              <dd className="break-all text-right text-neutral-600">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            {D.close}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default TecnicoDetalleModal;