import { AdminService } from '../services/AdminService';
import { asyncHandler } from '../utils/asyncHandler';

export class AdminController {
  constructor(private readonly admin: AdminService) {}

  stats = asyncHandler(async (_req, res) => {
    res.json(await this.admin.stats());
  });

  eventBookings = asyncHandler(async (req, res) => {
    res.json({ bookings: await this.admin.bookingsForEvent(req.params.id as string) });
  });
}
