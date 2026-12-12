import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminApi } from '../api/endpoints';
import { downloadTextFile } from '../lib/download';
import { makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import type { AdminBookingRow } from '../types';
import { EventBookingsModal } from './EventBookingsModal';

vi.mock('../api/endpoints', () => ({ adminApi: { eventBookings: vi.fn() } }));
vi.mock('../lib/download', () => ({ downloadTextFile: vi.fn() }));

const row = (over: Partial<AdminBookingRow> = {}): AdminBookingRow => ({
  id: 'b1',
  reference: 'TKT-AAAA1111',
  user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com' },
  tickets: 2,
  unitPrice: 1500,
  totalPrice: 3000,
  status: 'CONFIRMED',
  bookedAt: '2026-12-10T10:00:00.000Z',
  cancelledAt: null,
  ...over,
});

const event = makeEvent();
const open = () => renderWithProviders(<EventBookingsModal event={event} onClose={vi.fn()} />);

beforeEach(() => {
  vi.mocked(adminApi.eventBookings).mockReset();
  vi.mocked(downloadTextFile).mockReset();
});

describe('EventBookingsModal', () => {
  it('lists the bookings with a summary of the confirmed ones', async () => {
    vi.mocked(adminApi.eventBookings).mockResolvedValue([
      row(),
      row({ id: 'b2', reference: 'TKT-BBBB2222', user: { id: 'u2', name: 'Ben', email: 'ben@example.com' }, tickets: 5, totalPrice: 7500, status: 'CANCELLED' }),
    ]);
    open();

    expect(await screen.findByText('TKT-AAAA1111')).toBeInTheDocument();
    expect(screen.getByText('ben@example.com')).toBeInTheDocument();
    expect(screen.getByText(/1 confirmed booking · 2 tickets · ₹3,000/)).toBeInTheDocument();
    expect(adminApi.eventBookings).toHaveBeenCalledWith('e1');
  });

  it('says when nobody has booked and disables the export', async () => {
    vi.mocked(adminApi.eventBookings).mockResolvedValue([]);
    open();

    expect(await screen.findByText(/nobody has booked/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeDisabled();
  });

  it('exports a CSV named after the event code, neutralising spreadsheet formulas', async () => {
    vi.mocked(adminApi.eventBookings).mockResolvedValue([row({ user: { id: 'u1', name: '=HYPERLINK("http://x")', email: 'a@example.com' } })]);
    open();

    await userEvent.click(await screen.findByRole('button', { name: 'Export CSV' }));

    const [filename, content] = vi.mocked(downloadTextFile).mock.calls[0];
    expect(filename).toBe('bookings-ROCK-01.csv');
    expect(content).toContain('Reference,Customer,Email,Tickets');
    expect(content).toContain('TKT-AAAA1111');
    expect(content).toContain(`"'=HYPERLINK(""http://x"")"`);
  });

  it('shows the error when the bookings cannot be loaded', async () => {
    vi.mocked(adminApi.eventBookings).mockRejectedValue(new Error('boom'));
    open();
    expect(await screen.findByRole('alert')).toHaveTextContent(/something went wrong/i);
  });
});
