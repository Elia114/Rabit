import { EmptyState } from '@rabit/ui/native';
import { Screen } from '../screen';

export default function Earnings() {
  return (
    <Screen title="Mis ganancias">
      <EmptyState title="Sin entregas todavía" message="Verás tus ganancias, propinas y liquidaciones (fase 5)." />
    </Screen>
  );
}
