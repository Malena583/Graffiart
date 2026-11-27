import EntityForm from "../../components/EntityForm/EntityForm";
import Feedback from "../../components/Feedback/Feedback";
import StateMessage from "../../components/StateMessage/StateMessage";
import { PERFIL_FORM } from "../../constants/FORMS";
import { MESSAGES } from "../../constants/MESSAGES";
import { usePerfil, usePerfilForm } from "../../hooks/usePerfil";

const M = MESSAGES.profile;

const AdminPerfilForm = ({ perfil }) => {
  const { email, values, saving, error, success, onChange, onSubmit } =
    usePerfilForm(perfil);

  return (
    <div className="space-y-4">
      {error && <Feedback type="error">{error}</Feedback>}
      {success && <Feedback type="success">{success}</Feedback>}
      <EntityForm
        fields={[PERFIL_FORM.emailField, ...PERFIL_FORM.fields]}
        values={{ ...values, email }}
        onChange={onChange}
        onSubmit={onSubmit}
        submitLabel={saving ? M.saving : M.save}
        submitting={saving}
        columns={1}
      />
    </div>
  );
};

const AdminPerfil = () => {
  const { perfil, loading, error } = usePerfil();

  return (
    <div className="w-full space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="text-xl font-semibold text-neutral-900">{M.title}</h1>
      </header>
      <div className="max-w-3xl">
        {loading ? (
          <StateMessage>{M.loading}</StateMessage>
        ) : perfil ? (
          <AdminPerfilForm perfil={perfil} />
        ) : (
          <Feedback type="error">{error || M.loadError}</Feedback>
        )}
      </div>
    </div>
  );
};

export default AdminPerfil;
