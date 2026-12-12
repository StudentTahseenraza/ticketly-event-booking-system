import { HydratedDocument, Schema, Types, model } from 'mongoose';

export const BOOKING_STATUSES = ['CONFIRMED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export interface IBooking {
  user: Types.ObjectId;
  event: Types.ObjectId;
  tickets: number;
  unitPrice: number; // price per ticket at the moment of booking (snapshot)
  totalPrice: number; // unitPrice * tickets, rounded to 2 decimals
  bookedAt: Date;
  status: BookingStatus;
  cancelledAt?: Date;
}
export type BookingDocument = HydratedDocument<IBooking>;

const bookingSchema = new Schema<IBooking>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, required: true },
    status: { type: String, enum: BOOKING_STATUSES, required: true, default: 'CONFIRMED' },
    cancelledAt: { type: Date },
  },
  { timestamps: true },
);

bookingSchema.index({ user: 1, bookedAt: -1 }); // "My Bookings"
bookingSchema.index({ event: 1, status: 1 }); // "does this event have confirmed bookings?"

export const Booking = model<IBooking>('Booking', bookingSchema);
