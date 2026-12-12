import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { makeBooking, makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/endpoints', () => ({ bookingsApi: { mine: vi.fn(), cancel: vi.fn() } }));

const active = makeBooking({ id: 'b1', event: makeEvent({ name: 'Rock Night' }) });
const started = makeBooking({ id: 'b2', reference: 'TKT-STARTED2', event: makeEvent({ id: 'e2', name: 'Derby Day' }), canCancel: false });
const cancelled = makeBooking({
  id: 'b3',
  reference: 'TKT-CANCELL3',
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
  it('lists bookings with tickets, total, reference and status', async () => {
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getAllByText('₹3,000', { selector: 'dd' }).length).toBeGreaterThan(0);
    expect(screen.getByText('TKT-ABC12345')).toBeInTheDocument();
    expect(screen.getAllByText('Confirmed', { selector: 'span' })).toHaveLength(2);
    expect(screen.getByText('Cancelled', { selector: 'span' })).toBeInTheDocument();
  });

  it('summarises spending and tickets, ignoring cancelled bookings', async () => {
    renderWithProviders(<MyBookingsPage />);
    const summary = await screen.findByRole('region', { name: 'Booking summary' });

    expect(within(summary).getByText('₹6,000')).toBeInTheDocument(); // two confirmed bookings of ₹3,000
    expect(within(summary).getByText('Tickets bought').nextElementSibling).toHaveTextContent('4');
    expect(within(summary).getByText('Upcoming').nextElementSibling).toHaveTextContent('2');
  });

  it('filters the list with the tabs', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MyBookingsPage />);
    await screen.findByText('Rock Night');

    await user.click(screen.getByRole('tab', { name: /cancelled/i }));

    expect(screen.getByText('Jazz Evening')).toBeInTheDocument();
    expect(screen.queryByText('Rock Night')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /past/i }));
    expect(screen.getByText('No bookings in this tab.')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /all/i }));
    expect(screen.getByText('Rock Night')).toBeInTheDocument();
  });

  it('shows a Cancel button only on bookings the server says can be cancelled', async () => {
    renderWithProviders(<MyBookingsPage />);
    await screen.findByText('Rock Night');

    expect(screen.getAllByRole('button', { name: 'Cancel booking' })).toHaveLength(1);
    expect(screen.getByText(/cancellation closed/i)).toBeInTheDocument();
  });

  it('opens the e-ticket for a confirmed booking only', async () => {
    const user = userEvent.setup();
    renderWithProviders(<MyBookingsPage />);
    await screen.findByText('Rock Night');

    const buttons = screen.getAllByRole('button', { name: 'View ticket' });
    expect(buttons).toHaveLength(2); // none for the cancelled booking

    await user.click(buttons[0]);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveTextContent('Your e-ticket');
    expect(within(dialog).getByText('TKT-ABC12345')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Print ticket' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
    expect(await screen.findAllByText('Cancelled', { selector: 'span' })).toHaveLength(2);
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
    renderWithProviders(<MyBookingsPage />);

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /browse events/i })).toHaveAttribute('href', '/');
  });

  it('shows a placeholder when the event of a booking no longer exists', async () => {
    vi.mocked(bookingsApi.mine).mockResolvedValue([makeBooking({ event: null, status: 'CANCELLED', canCancel: false })]);
    renderWithProviders(<MyBookingsPage />);
    expect(await screen.findByText('Event no longer available')).toBeInTheDocument();
  });
});
