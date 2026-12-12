import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi, eventsApi } from '../api/endpoints';
import { saveSession } from '../auth/session';
import { inDays, makeBooking, makeEvent, USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { EventsPage } from './EventsPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: { search: vi.fn() },
  bookingsApi: { book: vi.fn() },
}));

const events = [
  makeEvent(),
  makeEvent({ id: 'e2', name: 'Sold Out Show', seatsAvailable: 0 }),
  makeEvent({ id: 'e3', name: 'Old Gig', startsAt: inDays(-1) }),
];

beforeEach(() => {
  saveSession({ token: 't', user: USER });
  vi.mocked(eventsApi.search).mockReset().mockResolvedValue(events);
  vi.mocked(bookingsApi.book).mockReset();
});

describe('EventsPage', () => {
  it('lists the upcoming events from the API', async () => {
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledTimes(1);
  });

  it('disables Book for sold-out and started events only', async () => {
    renderWithProviders(<EventsPage />);
    await screen.findByText('Rock Night');

    expect(screen.getByRole('button', { name: 'Book tickets for Rock Night' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Sold out for Sold Out Show' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Event started for Old Gig' })).toBeDisabled();
  });

  it('shows skeletons while loading', () => {
    vi.mocked(eventsApi.search).mockReturnValue(new Promise(() => undefined));
    renderWithProviders(<EventsPage />);
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('searches with the entered filters', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);
    await screen.findByText('Rock Night');

    await user.type(screen.getByLabelText('Event name'), 'rock');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() =>
      expect(eventsApi.search).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'rock' })),
    );
  });

  it('shows an empty state when nothing matches', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue([]);
    renderWithProviders(<EventsPage />);
    expect(await screen.findByText('No events found')).toBeInTheDocument();
  });

  it('shows the error and retries', async () => {
    vi.mocked(eventsApi.search).mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server.'));
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText('Cannot reach the server.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });

  it('books tickets through the modal and refreshes the list', async () => {
    vi.mocked(bookingsApi.book).mockResolvedValue(makeBooking());
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    await user.click(await screen.findByRole('button', { name: 'Book tickets for Rock Night' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.change(within(dialog).getByLabelText('Number of tickets'), { target: { value: '2' } });
    expect(within(dialog).getByText('₹3,000')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Confirm booking' }));

    await waitFor(() => expect(bookingsApi.book).toHaveBeenCalledWith('e1', 2));
    await waitFor(() => expect(eventsApi.search).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
