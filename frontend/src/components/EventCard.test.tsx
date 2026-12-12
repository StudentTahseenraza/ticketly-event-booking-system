import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { inDays, makeEvent } from '../test/factories';
import { EventCard } from './EventCard';

const now = new Date();

describe('EventCard', () => {
  it('shows the event details', () => {
    render(<EventCard event={makeEvent()} now={now} onBook={vi.fn()} />);

    expect(screen.getByRole('heading', { name: 'Rock Night' })).toBeInTheDocument();
    expect(screen.getByText('Hitex Arena')).toBeInTheDocument();
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByText('concert')).toBeInTheDocument();
    expect(screen.getByText('100 seats left')).toBeInTheDocument();
  });

  it('enables Book for an upcoming event with seats and reports the click', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={now} onBook={onBook} />);

    const button = screen.getByRole('button', { name: 'Book tickets for Rock Night' });
    expect(button).toBeEnabled();
    await userEvent.click(button);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables Book when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={now} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Sold out for Rock Night' })).toBeDisabled();
  });

  it('disables Book when the event has already started', () => {
    render(<EventCard event={makeEvent({ startsAt: inDays(-1) })} now={now} onBook={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Event started for Rock Night' })).toBeDisabled();
  });

  it('warns when only a few seats are left', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 3 })} now={now} onBook={vi.fn()} />);
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
  });

  it('shows Free for a zero price', () => {
    render(<EventCard event={makeEvent({ price: 0 })} now={now} onBook={vi.fn()} />);
    expect(screen.getByText('Free')).toBeInTheDocument();
  });
});
