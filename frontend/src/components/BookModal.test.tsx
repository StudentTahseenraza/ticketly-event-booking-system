import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { bookingsApi } from '../api/endpoints';
import { makeBooking, makeEvent } from '../test/factories';
import { renderWithProviders } from '../test/utils';
import { BookModal } from './BookModal';

vi.mock('../api/endpoints', () => ({ bookingsApi: { book: vi.fn() } }));

const event = makeEvent({ price: 1500, seatsAvailable: 5 });

function setup() {
  const onClose = vi.fn();
  const onChanged = vi.fn();
  renderWithProviders(<BookModal event={event} onClose={onClose} onChanged={onChanged} />);
  return { onClose, onChanged, input: screen.getByLabelText('Number of tickets') };
}
const confirmButton = () => screen.getByRole('button', { name: 'Confirm booking' });

beforeEach(() => vi.mocked(bookingsApi.book).mockReset());

describe('BookModal', () => {
  it('starts at one ticket with the matching total', () => {
    const { input } = setup();
    expect(input).toHaveValue(1);
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();
  });

  it('updates the total live as the count changes', () => {
    const { input } = setup();
    fireEvent.change(input, { target: { value: '3' } });
    expect(screen.getByText('₹4,500')).toBeInTheDocument();
  });

  it('steps the count with the plus and minus buttons, within 1..seats', async () => {
    const { input } = setup();
    const user = userEvent.setup();

    await user.click(screen.getByRole('button', { name: 'Add one ticket' }));
    expect(input).toHaveValue(2);
    await user.click(screen.getByRole('button', { name: 'Remove one ticket' }));
    await user.click(screen.getByRole('button', { name: 'Remove one ticket' }));
    expect(input).toHaveValue(1);

    fireEvent.change(input, { target: { value: '5' } });
    await user.click(screen.getByRole('button', { name: 'Add one ticket' }));
    expect(input).toHaveValue(5);
  });

  it.each([
    ['zero', '0'],
    ['negative', '-2'],
    ['fractional', '1.5'],
    ['empty', ''],
    ['more than the seats left', '6'],
  ])('disables confirmation for %s tickets', (_label, value) => {
    const { input } = setup();
    fireEvent.change(input, { target: { value } });
    expect(confirmButton()).toBeDisabled();
    expect(screen.getByText(/choose between 1 and 5 tickets/i)).toBeInTheDocument();
  });

  it('books, tells the page to refresh and shows the confirmation ticket', async () => {
    vi.mocked(bookingsApi.book).mockResolvedValue(makeBooking());
    const { input, onClose, onChanged } = setup();
    fireEvent.change(input, { target: { value: '2' } });

    await userEvent.click(confirmButton());

    expect(bookingsApi.book).toHaveBeenCalledWith('e1', 2);
    expect(onChanged).toHaveBeenCalled();
    expect(await screen.findByRole('heading', { name: /booking confirmed/i })).toBeInTheDocument();
    expect(screen.getAllByText('TKT-ABC12345').length).toBeGreaterThan(0);
    expect(onClose).not.toHaveBeenCalled(); // stays open so the user can see the ticket
  });

  it('closes from the confirmation with Done', async () => {
    vi.mocked(bookingsApi.book).mockResolvedValue(makeBooking());
    const { onClose } = setup();

    await userEvent.click(confirmButton());
    await userEvent.click(await screen.findByRole('button', { name: 'Done' }));

    expect(onClose).toHaveBeenCalled();
  });

  it('links to My Bookings from the confirmation', async () => {
    vi.mocked(bookingsApi.book).mockResolvedValue(makeBooking());
    setup();

    await userEvent.click(confirmButton());

    expect(await screen.findByRole('link', { name: 'View my bookings' })).toHaveAttribute('href', '/bookings');
  });

  it('keeps the dialog open, shows the server message and refreshes when booking is refused', async () => {
    vi.mocked(bookingsApi.book).mockRejectedValue(new ApiError(409, 'INSUFFICIENT_SEATS', 'Only 1 seat(s) left'));
    const { onClose, onChanged } = setup();

    await userEvent.click(confirmButton());

    expect(await screen.findByRole('alert')).toHaveTextContent('Only 1 seat(s) left');
    expect(onChanged).toHaveBeenCalled(); // seat counts on the page are stale
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes on Escape', async () => {
    const { onClose } = setup();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});
