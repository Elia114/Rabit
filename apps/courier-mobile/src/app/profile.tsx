import { EmptyState } from '@rabit/ui/native';
import { Screen } from '../screen';

export default function Profile() {
  return (
    <Screen title="Mi perfil">
      <EmptyState title="Inicia sesión" message="El registro y la validación de documentos llegan en la fase 1." />
    </Screen>
  );
}
