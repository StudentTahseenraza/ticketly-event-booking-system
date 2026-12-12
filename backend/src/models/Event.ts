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
  /** Optional longer text shown on the "View details" dialog. */
  description?: string;
  /** Optional poster image link (http/https). Empty = a category gradient is shown instead. */
  imageUrl?: string;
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
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    imageUrl: { type: String, trim: true, maxlength: 500, default: '' },
  },
  { timestamps: true },
);

export const Event = model<IEvent>('Event', eventSchema);
