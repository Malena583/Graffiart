import { useAuthStore } from "../../store/authStore";
import { ROLES } from "../../constants/APP";

const PerfilDato = ({ etiqueta, valor }) => (
  <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-4">
    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{etiqueta}</p>
    <p className="mt-1 text-sm font-medium text-neutral-900">{valor || "No informado"}</p>
  </div>
);

const TecnicoPerfil = () => {
  const usuario = useAuthStore((state) => state.usuario);

  return (
    <div className="space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-2xl font-semibold text-neutral-900">Mi perfil</h1>
        <p className="mt-1 text-sm text-neutral-500">Datos de tu sesión.</p>
      </header>
      <section className="max-w-3xl rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-neutral-900 text-lg font-semibold text-white">
            {usuario?.nombre?.[0]?.toUpperCase() || "T"}
          </div>
          <div>
            <p className="font-semibold text-neutral-900">{usuario?.nombre} {usuario?.apellido}</p>
            <p className="text-sm text-neutral-500">Cuenta técnica</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <PerfilDato etiqueta="Nombre" valor={usuario?.nombre} />
          <PerfilDato etiqueta="Apellido" valor={usuario?.apellido} />
          <PerfilDato etiqueta="Email" valor={usuario?.email} />
          <PerfilDato etiqueta="Teléfono" valor={usuario?.telefono} />
          <PerfilDato etiqueta="Rol" valor={usuario?.rol === ROLES.tecnico ? "Técnico" : usuario?.rol} />
        </div>
      </section>
    </div>
  );
};

export default TecnicoPerfil;
