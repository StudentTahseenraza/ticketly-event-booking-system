import { Types } from 'mongoose';
import { Booking, BookingDocument } from '../models/Booking';
import { Event } from '../models/Event';

export interface NewBooking {
  userId: string;
  eventId: string;
  tickets: number;
  unitPrice: number;
  totalPrice: number;
  bookedAt: Date;
}

export class BookingRepository {
  create(data: NewBooking): Promise<BookingDocument> {
    return Booking.create({
      user: new Types.ObjectId(data.userId),
      event: new Types.ObjectId(data.eventId),
      tickets: data.tickets,
      unitPrice: data.unitPrice,
      totalPrice: data.totalPrice,
      bookedAt: data.bookedAt,
      status: 'CONFIRMED',
    });
  }

  findById(id: string): Promise<BookingDocument | null> {
    return Booking.findById(id);
  }

  findByUser(userId: string): Promise<BookingDocument[]> {
    return Booking.find({ user: userId }).sort({ bookedAt: -1 });
  }

  /**
   * Atomic CONFIRMED -> CANCELLED flip. Returns null if the booking was not confirmed
   * (already cancelled, possibly by a simultaneous request) or does not belong to the user.
   */
  markCancelled(id: string, userId: string, at: Date): Promise<BookingDocument | null> {
    return Booking.findOneAndUpdate(
      { _id: id, user: userId, status: 'CONFIRMED' },
      { $set: { status: 'CANCELLED', cancelledAt: at } },
      { new: true },
    );
  }

  async hasConfirmedBookings(eventId: string): Promise<boolean> {
    return (await Booking.exists({ event: eventId, status: 'CONFIRMED' })) !== null;
  }

  findByEvent(eventId: string): Promise<BookingDocument[]> {
    return Booking.find({ event: eventId }).sort({ bookedAt: -1 });
  }

  countCancelled(): Promise<number> {
    return Booking.countDocuments({ status: 'CANCELLED' });
  }

  /** Revenue, tickets and booking count over all confirmed bookings. */
  async confirmedSummary(): Promise<{ revenue: number; tickets: number; bookings: number }> {
    const [row] = await Booking.aggregate<{ revenue: number; tickets: number; bookings: number }>([
      { $match: { status: 'CONFIRMED' } },
      {
        $group: {
          _id: null,
          revenue: { $sum: '$totalPrice' },
          tickets: { $sum: '$tickets' },
          bookings: { $sum: 1 },
        },
      },
    ]);
    return row ?? { revenue: 0, tickets: 0, bookings: 0 };
  }

  /** Events with the most confirmed tickets. */
  topEvents(limit: number) {
    return Booking.aggregate<{
      _id: { toString(): string };
      tickets: number;
      revenue: number;
      event: { code: string; name: string };
    }>([
      { $match: { status: 'CONFIRMED' } },
      { $group: { _id: '$event', tickets: { $sum: '$tickets' }, revenue: { $sum: '$totalPrice' } } },
      { $sort: { tickets: -1, revenue: -1 } },
      { $limit: limit },
      { $lookup: { from: Event.collection.name, localField: '_id', foreignField: '_id', as: 'event' } },
      { $unwind: '$event' },
      { $project: { tickets: 1, revenue: 1, 'event.code': 1, 'event.name': 1 } },
    ]);
  }
}
