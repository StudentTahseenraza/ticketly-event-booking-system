import { fireEvent, render, screen } from '@testing-library/react';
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

  it('shows a countdown for upcoming events but not for started ones', () => {
    const { rerender } = render(<EventCard event={makeEvent()} now={now} onBook={vi.fn()} />);
    expect(screen.getByText(/^Starts in/)).toBeInTheDocument();

    rerender(<EventCard event={makeEvent({ startsAt: inDays(-1) })} now={now} onBook={vi.fn()} />);
    expect(screen.queryByText(/^Starts in/)).not.toBeInTheDocument();
  });

  it('opens the details dialog from the View details button', async () => {
    const onDetails = vi.fn();
    const event = makeEvent();
    render(<EventCard event={event} now={now} onBook={vi.fn()} onDetails={onDetails} />);

    await userEvent.click(screen.getByRole('button', { name: 'View details for Rock Night' }));
    expect(onDetails).toHaveBeenCalledWith(event);
  });

  it('hides the details and heart buttons when no handlers are given', () => {
    render(<EventCard event={makeEvent()} now={now} onBook={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /view details/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /save rock night/i })).not.toBeInTheDocument();
  });

  it('toggles saved state with the heart button', async () => {
    const onToggleSave = vi.fn();
    const event = makeEvent();
    const { rerender } = render(<EventCard event={event} now={now} onBook={vi.fn()} saved={false} onToggleSave={onToggleSave} />);

    await userEvent.click(screen.getByRole('button', { name: 'Save Rock Night' }));
    expect(onToggleSave).toHaveBeenCalledWith(event);

    rerender(<EventCard event={event} now={now} onBook={vi.fn()} saved onToggleSave={onToggleSave} />);
    expect(screen.getByRole('button', { name: 'Remove Rock Night from saved' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('offers to notify the user when the event is sold out', () => {
    render(<EventCard event={makeEvent({ seatsAvailable: 0 })} now={now} onBook={vi.fn()} saved={false} onToggleSave={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Notify me when Rock Night has seats' })).toBeInTheDocument();
  });

  it('shows a badge when one is given', () => {
    render(<EventCard event={makeEvent()} now={now} onBook={vi.fn()} badge="Back in stock!" />);
    expect(screen.getByText('Back in stock!')).toBeInTheDocument();
  });

  it('shows the event image when there is one, otherwise a category poster', () => {
    const { container, rerender } = render(<EventCard event={makeEvent({ imageUrl: 'https://example.com/a.jpg' })} now={now} onBook={vi.fn()} />);
    expect(container.querySelector('img')).toHaveAttribute('src', 'https://example.com/a.jpg');
    expect(screen.queryByTestId('poster-fallback')).not.toBeInTheDocument();

    rerender(<EventCard event={makeEvent({ imageUrl: '' })} now={now} onBook={vi.fn()} />);
    expect(screen.getByTestId('poster-fallback')).toBeInTheDocument();
  });

  it('falls back to the poster when the image fails to load', () => {
    const { container } = render(<EventCard event={makeEvent({ imageUrl: 'https://example.com/broken.jpg' })} now={now} onBook={vi.fn()} />);
    fireEvent.error(container.querySelector('img')!);
    expect(screen.getByTestId('poster-fallback')).toBeInTheDocument();
  });

  it('supports the list layout', () => {
    render(<EventCard event={makeEvent()} now={now} onBook={vi.fn()} layout="list" />);
    expect(screen.getByRole('article').className).toContain('sm:flex-row');
  });
});
