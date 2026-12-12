import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { adminApi, eventsApi } from '../api/endpoints';
import { makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { AdminPage } from './AdminPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: { search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
  adminApi: { stats: vi.fn(), eventBookings: vi.fn() },
}));

const rock = makeEvent();

const emptyStats = {
  revenue: 0,
  ticketsSold: 0,
  confirmedBookings: 0,
  cancelledBookings: 0,
  upcomingEvents: 1,
  topEvents: [],
};

beforeEach(() => {
  Object.values(vi.mocked(eventsApi)).forEach((fn) => fn.mockReset());
  Object.values(vi.mocked(adminApi)).forEach((fn) => fn.mockReset());
  vi.mocked(eventsApi.search).mockResolvedValue({ events: [rock], total: 1, page: 1, limit: 100, totalPages: 1 });
  vi.mocked(adminApi.stats).mockResolvedValue(emptyStats);
  vi.mocked(adminApi.eventBookings).mockResolvedValue([]);
});

async function fillCreateForm() {
  fireEvent.change(screen.getByLabelText('Event code'), { target: { value: 'NEW-1' } });
  fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Open Mic' } });
  fireEvent.change(screen.getByLabelText('Venue'), { target: { value: 'T-Hub' } });
  fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '2027-05-01T18:00' } });
  fireEvent.change(screen.getByLabelText(/ticket price/i), { target: { value: '500' } });
  fireEvent.change(screen.getByLabelText('Seats'), { target: { value: '50' } });
}

describe('AdminPage', () => {
  it('lists events with their code, seats and actions', async () => {
    renderWithProviders(<AdminPage />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('ROCK-01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add seats to Rock Night' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete Rock Night' })).toBeInTheDocument();
  });

  it('creates an event with an ISO date and numeric fields, then reloads', async () => {
    vi.mocked(eventsApi.create).mockResolvedValue(makeEvent({ id: 'e9', name: 'Open Mic' }));
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'New event' }));
    await fillCreateForm();
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(eventsApi.create).toHaveBeenCalledWith({
      code: 'NEW-1',
      name: 'Open Mic',
      venue: 'T-Hub',
      category: 'concert',
      startsAt: new Date('2027-05-01T18:00').toISOString(),
      price: 500,
      seatsAvailable: 50,
      description: '',
      imageUrl: '',
    });
    expect(await screen.findByText('Event created')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledTimes(2);
  });

  it('blocks an incomplete form without calling the API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'New event' }));
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/required/i);
    expect(eventsApi.create).not.toHaveBeenCalled();
  });

  it('shows the duplicate-code error from the server and keeps the form open', async () => {
    vi.mocked(eventsApi.create).mockRejectedValue(new ApiError(409, 'CONFLICT', 'Event code already exists'));
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'New event' }));
    await fillCreateForm();
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Event code already exists');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('edits an event without offering the seat count', async () => {
    vi.mocked(eventsApi.update).mockResolvedValue({ ...rock, name: 'Rock Night 2' });
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'Edit Rock Night' }));
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveValue('Rock Night');

    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Rock Night 2' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(eventsApi.update).toHaveBeenCalledWith('e1', expect.objectContaining({ name: 'Rock Night 2', code: 'ROCK-01', price: 1500 }));
    expect(vi.mocked(eventsApi.update).mock.calls[0][1]).not.toHaveProperty('seatsAvailable');
  });

  it('adds seats', async () => {
    vi.mocked(eventsApi.addSeats).mockResolvedValue({ ...rock, seatsAvailable: 150 });
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Seats to add'), { target: { value: '50' } });
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(eventsApi.addSeats).toHaveBeenCalledWith('e1', 50);
  });

  it.each(['0', '-3', '1.5', ''])('rejects %p as a number of seats to add', async (value) => {
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'Add seats to Rock Night' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Seats to add'), { target: { value } });
    await user.click(within(dialog).getByRole('button', { name: 'Add seats' }));

    expect(within(dialog).getByRole('alert')).toBeInTheDocument();
    expect(eventsApi.addSeats).not.toHaveBeenCalled();
  });

  it('deletes after confirmation', async () => {
    vi.mocked(eventsApi.remove).mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));

    expect(eventsApi.remove).toHaveBeenCalledWith('e1');
    expect(await screen.findByText('Deleted Rock Night')).toBeInTheDocument();
  });

  it('explains why an event with bookings cannot be deleted', async () => {
    vi.mocked(eventsApi.remove).mockRejectedValue(
      new ApiError(409, 'EVENT_HAS_BOOKINGS', 'This event has confirmed bookings and cannot be deleted'),
    );
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'Delete Rock Night' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete event' }));

    expect(await screen.findByText('This event has confirmed bookings and cannot be deleted')).toBeInTheDocument();
  });

  it('saves an optional description and image link with a new event', async () => {
    vi.mocked(eventsApi.create).mockResolvedValue(makeEvent({ id: 'e9' }));
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'New event' }));
    await fillCreateForm();
    fireEvent.change(screen.getByLabelText('Description (optional)'), { target: { value: '  Bring a jacket.  ' } });
    fireEvent.change(screen.getByLabelText('Image link (optional)'), { target: { value: 'https://example.com/p.jpg' } });
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(eventsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'Bring a jacket.', imageUrl: 'https://example.com/p.jpg' }),
    );
  });

  it('blocks an image link that is not http(s)', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'New event' }));
    await fillCreateForm();
    fireEvent.change(screen.getByLabelText('Image link (optional)'), { target: { value: 'javascript:alert(1)' } });
    await user.click(screen.getByRole('button', { name: 'Create event' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/http/i);
    expect(eventsApi.create).not.toHaveBeenCalled();
  });

  it('prefills the description when editing and lets the admin clear it', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue({ events: [makeEvent({ description: 'Old text' })], total: 1, page: 1, limit: 100, totalPages: 1 });
    vi.mocked(eventsApi.update).mockResolvedValue(rock);
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'Edit Rock Night' }));
    expect(screen.getByLabelText('Description (optional)')).toHaveValue('Old text');
    fireEvent.change(screen.getByLabelText('Description (optional)'), { target: { value: '' } });
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(eventsApi.update).toHaveBeenCalledWith('e1', expect.objectContaining({ description: '' }));
  });

  it('shows the dashboard numbers and top events', async () => {
    vi.mocked(adminApi.stats).mockResolvedValue({
      revenue: 12500,
      ticketsSold: 9,
      confirmedBookings: 4,
      cancelledBookings: 2,
      upcomingEvents: 3,
      topEvents: [{ eventId: 'e1', code: 'ROCK-01', name: 'Top Seller', tickets: 6, revenue: 9000 }],
    });
    renderWithProviders(<AdminPage />);

    const dashboard = await screen.findByRole('region', { name: 'Dashboard' });
    expect(within(dashboard).getByText('₹12,500')).toBeInTheDocument();
    expect(within(dashboard).getByText('Tickets sold').nextElementSibling).toHaveTextContent('9');
    expect(within(dashboard).getByText('Top Seller')).toBeInTheDocument();
    expect(within(dashboard).getByText(/2 cancelled bookings/)).toBeInTheDocument();
  });

  it('opens the bookings of an event', async () => {
    vi.mocked(adminApi.eventBookings).mockResolvedValue([
      {
        id: 'b1',
        reference: 'TKT-AAAA1111',
        user: { id: 'u1', name: 'Asha Rao', email: 'asha@example.com' },
        tickets: 2,
        unitPrice: 1500,
        totalPrice: 3000,
        status: 'CONFIRMED',
        bookedAt: '2026-12-10T10:00:00.000Z',
        cancelledAt: null,
      },
    ]);
    const user = userEvent.setup();
    renderWithProviders(<AdminPage />);

    await user.click(await screen.findByRole('button', { name: 'View bookings for Rock Night' }));

    const dialog = await screen.findByRole('dialog');
    expect(await within(dialog).findByText('TKT-AAAA1111')).toBeInTheDocument();
    expect(adminApi.eventBookings).toHaveBeenCalledWith('e1');
  });
});
