import { EmptyState } from '@rabit/ui/native';
import { Screen } from '../screen';

export default function Search() {
  return (
    <Screen title="Buscar">
      <EmptyState title="Busca comida o tiendas" message="El buscador estará disponible en la fase 2." />
    </Screen>
  );
}
