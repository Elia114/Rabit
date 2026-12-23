import type { ComponentProps, ReactNode } from 'react';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@rabit/types';
import { orderStatusTone } from './tokens';

export function Button({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`min-h-12 rounded-xl bg-primary px-6 font-bold text-ink hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-45 ${className}`}
      {...props}
    />
  );
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const tone = orderStatusTone(status);
  return (
    <span
      className="inline-block rounded-full px-3 py-1 text-sm font-semibold"
      style={{ color: tone.text, backgroundColor: tone.background }}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function EmptyState(props: { title: string; message: string; children?: ReactNode }) {
  return (
    <section className="rounded-2xl bg-tint p-8 text-center">
      <h2 className="text-lg font-bold text-ink">{props.title}</h2>
      <p className="mx-auto mt-2 max-w-prose text-muted">{props.message}</p>
      {props.children}
    </section>
  );
}
