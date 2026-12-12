import { toBookingDto } from '../dto/bookingDto';
import { AuthenticatedRequest } from '../middleware/authenticate';
import { BookingService } from '../services/BookingService';
import { asyncHandler } from '../utils/asyncHandler';

export class BookingController {
  constructor(private readonly bookings: BookingService) {}

  book = asyncHandler(async (req, res) => {
    const user = (req as AuthenticatedRequest).user!; // set by authenticate
    const view = await this.bookings.book(user.id, req.params.id as string, req.body.tickets);
    res.status(201).json({ booking: toBookingDto(view) });
  });

  mine = asyncHandler(async (req, res) => {
    const user = (req as AuthenticatedRequest).user!;
    const views = await this.bookings.listForUser(user.id);
    res.json({ bookings: views.map(toBookingDto) });
  });

  cancel = asyncHandler(async (req, res) => {
    const user = (req as AuthenticatedRequest).user!;
    const view = await this.bookings.cancel(user.id, req.params.id as string);
    res.json({ booking: toBookingDto(view) });
  });
}
