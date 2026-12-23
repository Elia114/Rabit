import { useId, type ComponentProps, type ReactNode } from 'react';
import {
  ORDER_STATUS_LABELS, REVIEW_STATUS_LABELS, type OrderStatus, type ReviewStatus,
} from '@rabit/types';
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

export function LinkButton({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded-lg px-3 font-semibold text-primary-text hover:underline focus-visible:outline-2 focus-visible:outline-ink disabled:opacity-45 ${className}`}
      {...props}
    />
  );
}

const CONTROL =
  'mt-1 block min-h-12 w-full rounded-xl border border-[#8C8782] bg-white px-4 text-ink focus-visible:outline-2 focus-visible:outline-ink aria-invalid:border-danger';

type FieldProps = { label: string; error?: string | undefined };

function FieldFrame(props: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={props.id} className="text-sm font-semibold">
        {props.label}
      </label>
      {props.children}
      {props.error && (
        <p id={`${props.id}-error`} role="alert" className="mt-1 text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, error, ...input }: FieldProps & ComponentProps<'input'>) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error}>
      <input
        id={id}
        className={CONTROL}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...input}
      />
    </FieldFrame>
  );
}

export function SelectField({ label, error, ...select }: FieldProps & ComponentProps<'select'>) {
  const id = useId();
  return (
    <FieldFrame id={id} label={label} error={error}>
      <select
        id={id}
        className={CONTROL}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        {...select}
      />
    </FieldFrame>
  );
}

const NOTICE_TONES = {
  info: 'bg-tint text-ink',
  success: 'bg-[#DDF5E6] text-success',
  danger: 'bg-[#FCE8E6] text-danger',
};

export function Notice(props: { text: string; tone?: keyof typeof NOTICE_TONES }) {
  return (
    <p role="status" className={`rounded-xl p-4 ${NOTICE_TONES[props.tone ?? 'info']}`}>
      {props.text}
    </p>
  );
}

const REVIEW_TONES: Record<ReviewStatus, string> = {
  pending: 'bg-tint text-primary-text',
  approved: 'bg-[#DDF5E6] text-success',
  rejected: 'bg-[#FCE8E6] text-danger',
  suspended: 'bg-[#FCE8E6] text-danger',
};

export function ReviewBadge({ status }: { status: ReviewStatus }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-semibold ${REVIEW_TONES[status]}`}>
      {REVIEW_STATUS_LABELS[status]}
    </span>
  );
}

/** Selector de archivo con el aspecto de un enlace. */
export function FileButton(props: {
  label: string;
  accept: string;
  disabled?: boolean;
  onFile: (file: File) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 font-semibold text-primary-text focus-within:outline-2 focus-within:outline-ink hover:underline">
      {props.children}
      <input
        type="file"
        aria-label={props.label}
        accept={props.accept}
        className="sr-only"
        disabled={props.disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Permite elegir el mismo archivo otra vez después de un error.
          event.target.value = '';
          if (file) props.onFile(file);
        }}
      />
    </label>
  );
}
