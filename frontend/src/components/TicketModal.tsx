import type { Booking } from '../types';
import { Modal } from './Modal';
import { TicketView } from './TicketView';
import { btnPrimary, btnSecondary } from './ui';

/** Shows the e-ticket with a Print button (the print stylesheet prints only the ticket). */
export function TicketModal({ booking, onClose }: { booking: Booking; onClose: () => void }) {
  return (
    <Modal title="Your e-ticket" onClose={onClose} size="lg">
      <TicketView booking={booking} />
      <div className="no-print mt-5 flex justify-end gap-3">
        <button type="button" className={btnSecondary} onClick={onClose}>
          Close
        </button>
        <button type="button" className={btnPrimary} onClick={() => window.print()}>
          Print ticket
        </button>
      </div>
    </Modal>
  );
}
