import Image from 'next/image';
import { MerchantPanel } from '../merchant-panel';

export default function Home() {
  return (
    <div className="mx-auto max-w-5xl p-6">
      <header className="mb-6 flex items-center gap-4 border-b border-border pb-4">
        <Image src="/rabit-mark.svg" alt="" width={56} height={56} unoptimized />
        <h1 className="text-2xl font-bold">RABIT Negocios</h1>
      </header>
      <main>
        <MerchantPanel />
      </main>
    </div>
  );
}
