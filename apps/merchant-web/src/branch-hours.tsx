'use client';

import { useEffect, useState } from 'react';
import { errorMessage } from '@rabit/api-client';
import { WEEKDAYS } from '@rabit/types';
import { useAuth } from '@rabit/ui/auth';
import { Button, Notice } from '@rabit/ui/web';

type Day = { open: boolean; opens: string; closes: string };
type Branch = { id: string; name: string; days: Record<number, Day> };

const CLOSED: Day = { open: false, opens: '09:00', closes: '22:00' };

export function BranchHours({ merchantId }: { merchantId: string }) {
  const { db } = useAuth();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void db
      .from('merchant_branches')
      .select('id, name, merchant_hours(weekday, opens_at, closes_at)')
      .eq('merchant_id', merchantId)
      .order('created_at')
      .then(({ data, error }) => {
        if (!active) return;
        if (error) return setMessage(errorMessage(error));
        setBranches(
          data.map(({ id, name, merchant_hours }) => ({
            id,
            name,
            days: Object.fromEntries(
              WEEKDAYS.map(({ value }) => {
                const saved = merchant_hours.find((h) => h.weekday === value);
                return [
                  value,
                  saved
                    ? { open: true, opens: saved.opens_at.slice(0, 5), closes: saved.closes_at.slice(0, 5) }
                    : CLOSED,
                ];
              }),
            ),
          })),
        );
      });
    return () => {
      active = false;
    };
  }, [db, merchantId]);

  return (
    <div className="mt-6">
      <h3 className="font-bold">Horario de atención</h3>
      {message && <Notice text={message} tone="danger" />}
      {branches.map((branch) => (
        <HoursForm key={branch.id} branch={branch} />
      ))}
    </div>
  );
}

function HoursForm({ branch }: { branch: Branch }) {
  const { db } = useAuth();
  const [days, setDays] = useState(branch.days);
  const [notice, setNotice] = useState<{ text: string; tone: 'success' | 'danger' } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    const hours = Object.entries(days)
      .filter(([, day]) => day.open)
      .map(([weekday, day]) => ({
        weekday: Number(weekday), opens_at: day.opens, closes_at: day.closes,
      }));
    if (hours.some((h) => !h.opens_at || !h.closes_at)) {
      return setNotice({ text: 'Completa las horas de los días abiertos.', tone: 'danger' });
    }
    setBusy(true);
    const { error } = await db.rpc('save_branch_hours', { p_branch_id: branch.id, p_hours: hours });
    setNotice(
      error
        ? { text: errorMessage(error), tone: 'danger' }
        : { text: 'Guardamos el horario.', tone: 'success' },
    );
    setBusy(false);
  }

  const time = 'min-h-11 rounded-lg border border-[#8C8782] px-2 focus-visible:outline-2 focus-visible:outline-ink';
  return (
    <fieldset className="mt-2 rounded-xl border border-border p-4">
      <legend className="px-1 text-sm font-semibold">{branch.name}</legend>
      <ul className="space-y-1">
        {WEEKDAYS.map(({ value, label }) => {
          const day = days[value] ?? CLOSED;
          const change = (patch: Partial<Day>) => setDays({ ...days, [value]: { ...day, ...patch } });
          return (
            <li key={value} className="flex min-h-12 flex-wrap items-center gap-3">
              <label className="flex min-h-11 w-32 items-center gap-2">
                <input
                  type="checkbox"
                  className="size-5 accent-primary-text"
                  checked={day.open}
                  onChange={(event) => change({ open: event.target.checked })}
                />
                {label}
              </label>
              {day.open ? (
                <>
                  <input
                    type="time"
                    aria-label={`${label}: abre`}
                    className={time}
                    value={day.opens}
                    onChange={(event) => change({ opens: event.target.value })}
                  />
                  <span>a</span>
                  <input
                    type="time"
                    aria-label={`${label}: cierra`}
                    className={time}
                    value={day.closes}
                    onChange={(event) => change({ closes: event.target.value })}
                  />
                  {day.opens && day.closes && day.closes <= day.opens && (
                    <span className="text-sm text-muted">Cierra al día siguiente</span>
                  )}
                </>
              ) : (
                <span className="text-muted">Cerrado</span>
              )}
            </li>
          );
        })}
      </ul>
      {notice && <Notice {...notice} />}
      <Button className="mt-3" disabled={busy} onClick={() => void save()}>
        Guardar horario
      </Button>
    </fieldset>
  );
}
