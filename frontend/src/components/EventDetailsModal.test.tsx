import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { inDays, makeEvent } from '../test/factories';
import { EventDetailsModal } from './EventDetailsModal';

const now = new Date();

describe('EventDetailsModal', () => {
  it('shows the description and the event facts', () => {
    render(
      <EventDetailsModal
        event={makeEvent({ description: 'Doors open at six.\nBring ID.' })}
        now={now}
        onBook={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog')).toHaveTextContent('Rock Night');
    expect(screen.getByText(/Doors open at six/)).toBeInTheDocument();
    expect(screen.getByText('Hitex Arena')).toBeInTheDocument();
    expect(screen.getByText('₹1,500')).toBeInTheDocument();
    expect(screen.getByText('ROCK-01')).toBeInTheDocument();
  });

  it('says so when the organiser gave no description', () => {
    render(<EventDetailsModal event={makeEvent({ description: '   ' })} now={now} onBook={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText(/has not added a description/i)).toBeInTheDocument();
  });

  it('shows description text as plain text, never as HTML', () => {
    render(<EventDetailsModal event={makeEvent({ description: '<b>bold</b>' })} now={now} onBook={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText('<b>bold</b>')).toBeInTheDocument();
  });

  it('lets the user book an available event', async () => {
    const onBook = vi.fn();
    const event = makeEvent();
    render(<EventDetailsModal event={event} now={now} onBook={onBook} onClose={vi.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Book tickets' }));
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it.each([
    ['sold out', { seatsAvailable: 0 }, 'Sold out'],
    ['already started', { startsAt: inDays(-1) }, 'Event started'],
  ])('disables booking when the event is %s', (_label, over, text) => {
    render(<EventDetailsModal event={makeEvent(over)} now={now} onBook={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByRole('button', { name: text })).toBeDisabled();
  });

  it('can save the event, and offers Notify me when sold out', async () => {
    const onToggleSave = vi.fn();
    const { rerender } = render(
      <EventDetailsModal event={makeEvent()} now={now} onBook={vi.fn()} onClose={vi.fn()} saved={false} onToggleSave={onToggleSave} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /♡ Save/ }));
    expect(onToggleSave).toHaveBeenCalled();

    rerender(
      <EventDetailsModal event={makeEvent({ seatsAvailable: 0 })} now={now} onBook={vi.fn()} onClose={vi.fn()} saved={false} onToggleSave={onToggleSave} />,
    );
    expect(screen.getByRole('button', { name: /Notify me/ })).toBeInTheDocument();
  });

  it('closes with the Close button and Escape', async () => {
    const onClose = vi.fn();
    render(<EventDetailsModal event={makeEvent()} now={now} onBook={vi.fn()} onClose={onClose} />);

    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
