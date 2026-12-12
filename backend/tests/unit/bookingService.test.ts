import { BookingRepository } from '../../src/repositories/BookingRepository';
import { EventRepository } from '../../src/repositories/EventRepository';
import { BookingService } from '../../src/services/BookingService';
import { NOW } from '../helpers/events';
import { TestClock } from '../helpers/TestClock';

describe('BookingService.book', () => {
  it('gives the seats back if the booking cannot be saved', async () => {
    const events = {
      reserveSeats: jest.fn().mockResolvedValue({ price: 100 }),
      addSeats: jest.fn().mockResolvedValue(null),
    };
    const bookings = { create: jest.fn().mockRejectedValue(new Error('db down')) };
    const service = new BookingService(
      bookings as unknown as BookingRepository,
      events as unknown as EventRepository,
      new TestClock(NOW),
    );

    await expect(service.book('u1', 'e1', 3)).rejects.toThrow('db down');
    expect(events.addSeats).toHaveBeenCalledWith('e1', 3);
  });
});
