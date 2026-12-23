import { EmptyState } from '@rabit/ui/native';
import { Screen } from '../screen';

export default function Orders() {
  return (
    <Screen title="Mis pedidos">
      <EmptyState title="Aún no tienes pedidos" message="Aquí verás tus pedidos y su seguimiento en vivo." />
    </Screen>
  );
}
