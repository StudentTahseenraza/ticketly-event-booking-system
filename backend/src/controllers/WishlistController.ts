import { toEventDto } from '../dto/eventDto';
import { AuthenticatedRequest } from '../middleware/authenticate';
import { WishlistService } from '../services/WishlistService';
import { asyncHandler } from '../utils/asyncHandler';

export class WishlistController {
  constructor(private readonly wishlist: WishlistService) {}

  list = asyncHandler(async (req, res) => {
    const user = (req as AuthenticatedRequest).user!;
    const views = await this.wishlist.list(user.id);
    res.json({
      items: views.map((v) => ({
        event: toEventDto(v.event),
        savedAt: v.savedAt.toISOString(),
        nowAvailable: v.nowAvailable,
      })),
    });
  });

  add = asyncHandler(async (req, res) => {
    const user = (req as AuthenticatedRequest).user!;
    await this.wishlist.add(user.id, req.params.eventId as string);
    res.status(204).send();
  });

  remove = asyncHandler(async (req, res) => {
    const user = (req as AuthenticatedRequest).user!;
    await this.wishlist.remove(user.id, req.params.eventId as string);
    res.status(204).send();
  });
}
