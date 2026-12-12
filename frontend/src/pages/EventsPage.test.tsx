import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi, eventsApi } from '../api/endpoints';
import { saveSession } from '../auth/session';
import { inDays, makeBooking, makeEvent, USER } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import type { EventItem, EventPage } from '../types';
import { EventsPage } from './EventsPage';

vi.mock('../api/endpoints', () => ({
  eventsApi: { search: vi.fn() },
  bookingsApi: { book: vi.fn() },
}));

const page = (events: EventItem[], total = events.length): EventPage => ({
  events,
  total,
  page: 1,
  limit: 9,
  totalPages: 1,
});

const events = [
  makeEvent({ description: 'Doors open at six.' }),
  makeEvent({ id: 'e2', name: 'Sold Out Show', seatsAvailable: 0 }),
  makeEvent({ id: 'e3', name: 'Old Gig', startsAt: inDays(-1) }),
];

beforeEach(() => {
  localStorage.clear();
  saveSession({ token: 't', user: USER });
  vi.mocked(eventsApi.search).mockReset().mockResolvedValue(page(events));
  vi.mocked(bookingsApi.book).mockReset();
});

describe('EventsPage', () => {
  it('lists the upcoming events from the API, soonest first, one page at a time', async () => {
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();
    expect(eventsApi.search).toHaveBeenCalledTimes(1);
    expect(eventsApi.search).toHaveBeenCalledWith(
      expect.objectContaining({ name: '' }),
      { sortBy: 'date', order: 'asc', page: 1, limit: 9 },
    );
  });

  it('shows how many events were found', async () => {
    renderWithProviders(<EventsPage />);
    expect(await screen.findByText('3 events found')).toBeInTheDocument();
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
      expect(eventsApi.search).toHaveBeenLastCalledWith(expect.objectContaining({ name: 'rock' }), expect.anything()),
    );
  });

  it('shows an empty state when nothing matches', async () => {
    vi.mocked(eventsApi.search).mockResolvedValue(page([]));
    renderWithProviders(<EventsPage />);
    expect(await screen.findByText('No events found')).toBeInTheDocument();
    expect(screen.getByText('0 events found')).toBeInTheDocument();
  });

  it('shows the error and retries', async () => {
    vi.mocked(eventsApi.search).mockRejectedValueOnce(new ApiError(0, 'NETWORK_ERROR', 'Cannot reach the server.'));
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText('Cannot reach the server.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Rock Night')).toBeInTheDocument();
  });

  it('books tickets, shows the confirmation ticket and refreshes the list', async () => {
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
    expect(await screen.findByRole('heading', { name: /booking confirmed/i })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('shows a removable chip for each applied filter', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);
    await screen.findByText('Rock Night');

    await user.selectOptions(screen.getByLabelText('Category'), 'concert');
    await user.click(screen.getByRole('button', { name: 'Search' }));

    const chip = await screen.findByRole('button', { name: 'Remove filter Concert' });
    await user.click(chip);

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Remove filter Concert' })).not.toBeInTheDocument());
    expect(screen.getByLabelText('Category')).toHaveValue('');
    expect(eventsApi.search).toHaveBeenLastCalledWith(expect.objectContaining({ category: '' }), expect.anything());
  });

  it('re-sorts through the API', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);
    await screen.findByText('Rock Night');

    await user.selectOptions(screen.getByLabelText('Sort events'), 'price-asc');

    await waitFor(() =>
      expect(eventsApi.search).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({ sortBy: 'price', order: 'asc', page: 1 }),
      ),
    );
  });

  it('loads more events on demand and appends them without duplicates', async () => {
    // The page size is 9, so a first page is nine events and the tenth is on page 2.
    const first = Array.from({ length: 9 }, (_, i) => makeEvent({ id: `p${i}`, name: `Event ${i}` }));
    const second = [makeEvent({ id: 'p8', name: 'Event 8' }), makeEvent({ id: 'p9', name: 'Event 9' })]; // p8 repeats
    vi.mocked(eventsApi.search).mockImplementation(async (_f, o) => page(o?.page === 2 ? second : first, 10));
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    expect(await screen.findByText('Event 0')).toBeInTheDocument();
    expect(screen.getByText('10 events found')).toBeInTheDocument();
    expect(screen.queryByText('Event 9')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Load more events' }));

    expect(await screen.findByText('Event 9')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { name: 'Event 8' })).toHaveLength(1);
    expect(eventsApi.search).toHaveBeenLastCalledWith(expect.anything(), expect.objectContaining({ page: 2, limit: 9 }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Load more events' })).not.toBeInTheDocument());
  });

  it('does not offer Load more when everything is already shown', async () => {
    renderWithProviders(<EventsPage />);
    await screen.findByText('Rock Night');
    expect(screen.queryByRole('button', { name: 'Load more events' })).not.toBeInTheDocument();
  });

  it('switches between grid and list view and remembers the choice', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);
    await screen.findByText('Rock Night');
    expect(screen.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: 'List view' }));

    expect(screen.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
    expect(localStorage.getItem('ticketing.view')).toBe('list');
    expect(screen.getAllByRole('article')[0].className).toContain('sm:flex-row');
  });

  it('opens the description dialog and can continue to booking from it', async () => {
    const user = userEvent.setup();
    renderWithProviders(<EventsPage />);

    await user.click(await screen.findByRole('button', { name: 'View details for Rock Night' }));
    const details = screen.getByRole('dialog');
    expect(details).toHaveTextContent('Doors open at six.');

    await user.click(within(details).getByRole('button', { name: 'Book tickets' }));

    expect(await screen.findByRole('heading', { name: 'Book Rock Night' })).toBeInTheDocument();
  });
});
