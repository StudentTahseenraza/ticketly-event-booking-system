import { render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeBooking } from '../test/factories';
import { TicketView } from './TicketView';

describe('TicketView', () => {
  it('shows the event, tickets, total and booking reference', () => {
    render(<TicketView booking={makeBooking({ tickets: 3, totalPrice: 4500 })} />);

    expect(screen.getByText('Rock Night')).toBeInTheDocument();
    expect(screen.getByText('TKT-ABC12345')).toBeInTheDocument();
    expect(screen.getByText('₹4,500')).toBeInTheDocument();
    expect(screen.getByText('Confirmed')).toBeInTheDocument();
  });

  it('marks a cancelled booking', () => {
    render(<TicketView booking={makeBooking({ status: 'CANCELLED' })} />);
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('renders a QR code that encodes the reference', async () => {
    render(<TicketView booking={makeBooking()} />);

    const qr = screen.getByRole('img', { name: 'QR code for TICKETLY:TKT-ABC12345' });
    await waitFor(() => expect(qr.querySelector('svg')).not.toBeNull());
  });

  it('copes with a booking whose event no longer exists', () => {
    render(<TicketView booking={makeBooking({ event: null })} />);
    expect(screen.getByText('Event no longer available')).toBeInTheDocument();
  });
});
