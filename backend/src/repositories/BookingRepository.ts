import { Types } from 'mongoose';
import { Booking, BookingDocument } from '../models/Booking';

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
}
