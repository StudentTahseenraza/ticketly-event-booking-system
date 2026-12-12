import { useEffect, useState } from 'react';
import { errorMessage } from '../api/client';
import { adminApi } from '../api/endpoints';
import { toCsv } from '../lib/csv';
import { downloadTextFile } from '../lib/download';
import { formatDateTime, formatPrice } from '../lib/format';
import type { AdminBookingRow, EventItem } from '../types';
import { Modal } from './Modal';
import { btnPrimary, btnSecondary } from './ui';

const CSV_HEADER = ['Reference', 'Customer', 'Email', 'Tickets', 'Unit price', 'Total', 'Status', 'Booked at', 'Cancelled at'];

/** Everyone who booked one event, with a CSV export. */
export function EventBookingsModal({ event, onClose }: { event: EventItem; onClose: () => void }) {
  const [rows, setRows] = useState<AdminBookingRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    adminApi.eventBookings(event.id).then(
      (r) => !cancelled && setRows(r),
      (err) => !cancelled && setError(errorMessage(err)),
    );
    return () => {
      cancelled = true;
    };
  }, [event.id]);

  const confirmed = (rows ?? []).filter((r) => r.status === 'CONFIRMED');
  const tickets = confirmed.reduce((sum, r) => sum + r.tickets, 0);
  const revenue = confirmed.reduce((sum, r) => sum + r.totalPrice, 0);

  function exportCsv() {
    if (!rows) return;
    const body = rows.map((r) => [
      r.reference,
      r.user?.name ?? '',
      r.user?.email ?? '',
      r.tickets,
      r.unitPrice,
      r.totalPrice,
      r.status,
      r.bookedAt,
      r.cancelledAt ?? '',
    ]);
    downloadTextFile(`bookings-${event.code}.csv`, toCsv([CSV_HEADER, ...body]));
  }

  return (
    <Modal title={`Bookings: ${event.name}`} onClose={onClose} size="lg">
      {error ? (
        <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      ) : rows === null ? (
        <div className="h-24 animate-pulse rounded-xl bg-slate-200" aria-busy="true" aria-label="Loading bookings" />
      ) : rows.length === 0 ? (
        <p className="text-sm text-slate-500">Nobody has booked this event yet.</p>
      ) : (
        <>
          <p className="mb-3 text-sm text-slate-600">
            {confirmed.length} confirmed booking{confirmed.length === 1 ? '' : 's'} · {tickets} ticket{tickets === 1 ? '' : 's'} ·{' '}
            {formatPrice(revenue) === 'Free' ? '₹0' : formatPrice(revenue)}
          </p>
          <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-3 py-2">Reference</th>
                  <th scope="col" className="px-3 py-2">Customer</th>
                  <th scope="col" className="px-3 py-2">Tickets</th>
                  <th scope="col" className="px-3 py-2">Total</th>
                  <th scope="col" className="px-3 py-2">Status</th>
                  <th scope="col" className="px-3 py-2">Booked</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="px-3 py-2 font-mono text-xs">{r.reference}</td>
                    <td className="px-3 py-2">
                      <p className="font-medium text-slate-900">{r.user?.name ?? 'Unknown user'}</p>
                      <p className="text-xs text-slate-500">{r.user?.email}</p>
                    </td>
                    <td className="px-3 py-2">{r.tickets}</td>
                    <td className="px-3 py-2">{formatPrice(r.totalPrice)}</td>
                    <td className="px-3 py-2">{r.status === 'CONFIRMED' ? 'Confirmed' : 'Cancelled'}</td>
                    <td className="whitespace-nowrap px-3 py-2">{formatDateTime(r.bookedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      <div className="mt-5 flex justify-end gap-3">
        <button type="button" className={btnSecondary} onClick={onClose}>
          Close
        </button>
        <button type="button" className={btnPrimary} disabled={!rows || rows.length === 0} onClick={exportCsv}>
          Export CSV
        </button>
      </div>
    </Modal>
  );
}
