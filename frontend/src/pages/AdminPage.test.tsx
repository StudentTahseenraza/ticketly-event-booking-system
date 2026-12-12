import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { eventsApi } from '../api/endpoints';
import { makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { AdminPage } from './AdminPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: { search: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn(), addSeats: vi.fn() },
}));

const rock = makeEvent();

beforeEach(() => {
  Object.values(vi.mocked(eventsApi)).forEach((fn) => fn.mockReset());
  vi.mocked(eventsApi.search).mockResolvedValue([rock]);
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
});
