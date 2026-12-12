import { HydratedDocument, Schema, Types, model } from 'mongoose';

export interface IWishlistItem {
  user: Types.ObjectId;
  event: Types.ObjectId;
  /** True when the event had no seats at the time it was saved ("notify me when available"). */
  wasSoldOut: boolean;
  createdAt?: Date;
}
export type WishlistDocument = HydratedDocument<IWishlistItem>;

const wishlistSchema = new Schema<IWishlistItem>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
    wasSoldOut: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// One saved entry per user and event.
wishlistSchema.index({ user: 1, event: 1 }, { unique: true });

export const Wishlist = model<IWishlistItem>('Wishlist', wishlistSchema);
