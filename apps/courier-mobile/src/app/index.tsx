import { EmptyState } from '@rabit/ui/native';
import { Screen } from '../screen';

export default function Delivery() {
  return (
    <Screen title="RABIT Repartidor">
      <EmptyState title="No estás conectado" message="Aquí activarás tu disponibilidad y recibirás ofertas de reparto (fase 3)." />
    </Screen>
  );
}
