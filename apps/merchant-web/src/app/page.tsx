import Image from 'next/image';
import { EmptyState } from '@rabit/ui/web';

const sections: { name: string; detail: string; phase: number }[] = [
  { name: 'Registro', detail: 'Establecimiento, documentos y sucursales', phase: 1 },
  { name: 'Catálogo', detail: 'Productos, precios, complementos e inventario', phase: 2 },
  { name: 'Pedidos', detail: 'Recepción en tiempo real y preparación', phase: 2 },
  { name: 'Promociones', detail: 'Ofertas y cupones propios', phase: 5 },
  { name: 'Reportes', detail: 'Ventas, comisiones y exportación', phase: 5 },
  { name: 'Liquidaciones', detail: 'Pagos de RABIT a tu negocio', phase: 5 },
];

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl p-6">
      <header className="flex items-center gap-4 border-b border-border pb-4">
        <Image src="/rabit-mark.svg" alt="" width={56} height={56} unoptimized />
        <h1 className="text-2xl font-bold">RABIT Negocios</h1>
      </header>
      <main className="mt-6 space-y-6">
        <EmptyState title="Panel en construcción" message="Estas son las secciones previstas y la fase en la que se entregan." />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((section) => (
            <li key={section.name} className="rounded-2xl border border-border p-5">
              <h2 className="font-bold">{section.name}</h2>
              <p className="mt-1 text-sm text-muted">{section.detail}</p>
              <p className="mt-3 text-sm font-semibold text-primary-text">Fase {section.phase}</p>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
