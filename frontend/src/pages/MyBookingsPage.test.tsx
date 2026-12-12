import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { makeBooking, makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/endpoints', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }));

const active = makeBooking({ id: 'b1', event: makeEvent({ name: 'Rock Night' }) });
const started = makeBooking({ id: 'b2', event: makeEvent({ id: 'e2', name: 'Derby Day' }), canCancel: false });
const cancelled = makeBooking({
  id: 'b3',
  event: makeEvent({ id: 'e3', name: 'Jazz Evening' }),
  status: 'CANCELLED',
  canCancel: false,
  cancelledAt: new Date().toISOString(),
});

beforeEach(() => {
  vi.mocked(bookingsApi.mine).mockReset().mockResolvedValue([active, started, cancelled]);
  vi.mocked(bookingsApi.cancel).mockReset();
});

describe('MyBookingsPage', () => {
  it('lists bookings with tickets, total and status', async () => {
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getAllByText('₹3,000', { selector: 'dd' }).length).toBeGreaterThan(0);
    expect(screen.getAllByText('Confirmed')).toHaveLength(2);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('shows a Cancel button only on bookings the server says can be cancelled', async () => {
    renderWithProviders(<MyBookingsPage />);
    await screen.findByText('Rock Night');

    expect(screen.getAllByRole('button', { name: 'Cancel booking' })).toHaveLength(1);
    expect(screen.getByText(/cancellation closed/i)).toBeInTheDocument();
  });

  it('asks for confirmation, cancels and shows the booking as cancelled', async () => {
    vi.mocked(bookingsApi.cancel).mockResolvedValue({ ...active, status: 'CANCELLED', canCancel: false, cancelledAt: new Date().toISOString() });
    const user = userEvent.setup();
    renderWithProviders(<MyBookingsPage />);

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Rock Night');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    expect(bookingsApi.cancel).toHaveBeenCalledWith('b1');
    expect(await screen.findAllByText('Cancelled')).toHaveLength(2);
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('keeps the booking when the user changes their mind', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MyBookingsPage />);

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Keep booking' }));

    expect(bookingsApi.cancel).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the server reason and reloads when cancellation is refused', async () => {
    vi.mocked(bookingsApi.cancel).mockRejectedValue(
      new ApiError(409, 'EVENT_STARTED', 'Cannot cancel: the event has already started'),
    );
    const user = userEvent.setup();
    renderWithProviders(<MyBookingsPage />);

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, cancel booking' }));

    expect(await screen.findByText('Cannot cancel: the event has already started')).toBeInTheDocument();
    expect(bookingsApi.mine).toHaveBeenCalledTimes(2);
  });

  it('shows an empty state with a link to the events', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([]);
    renderWithProviders(<MemoryRouter><MyBookingsPage /></MemoryRouter>);

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });

  it('shows a placeholder when the event of a booking no longer exists', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([makeBooking({ event: null, status: 'CANCELLED', canCancel: false })]);
    renderWithProviders(<MyBookingsPage />);
    expect(await screen.findByText('Event no longer available')).toBeInTheDocument();
  });
});
