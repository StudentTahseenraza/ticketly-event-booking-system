import { HydratedDocument, Schema, model } from 'mongoose';

export const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

export interface IEvent {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: Date;
  price: number;
  seatsAvailable: number;
}
export type EventDocument = HydratedDocument<IEvent>;

const eventSchema = new Schema<IEvent>(
  {
    // The unique index is the source of truth for "no two events share a code".
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    startsAt: { type: Date, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    seatsAvailable: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

export const Event = model<IEvent>('Event', eventSchema);
