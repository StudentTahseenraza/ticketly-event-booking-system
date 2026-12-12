import { Wishlist, WishlistDocument } from '../models/Wishlist';
import { isDuplicateKeyError } from '../utils/mongoErrors';

export class WishlistRepository {
  /** Idempotent: saving the same event twice keeps the first entry. */
  async add(userId: string, eventId: string, wasSoldOut: boolean): Promise<void> {
    try {
      await Wishlist.updateOne(
        { user: userId, event: eventId },
        { $setOnInsert: { wasSoldOut } },
        { upsert: true },
      );
    } catch (err) {
      if (!isDuplicateKeyError(err)) throw err; // a simultaneous duplicate save is fine
    }
  }

  async remove(userId: string, eventId: string): Promise<void> {
    await Wishlist.deleteOne({ user: userId, event: eventId });
  }

  listByUser(userId: string): Promise<WishlistDocument[]> {
    return Wishlist.find({ user: userId }).sort({ createdAt: -1 });
  }
}
