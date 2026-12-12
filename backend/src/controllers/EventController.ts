import { toEventDto } from '../dto/eventDto';
import { EventService } from '../services/EventService';
import { asyncHandler } from '../utils/asyncHandler';

export class EventController {
  constructor(private readonly events: EventService) {}

  create = asyncHandler(async (req, res) => {
    const event = await this.events.create(req.body);
    res.status(201).json({ event: toEventDto(event) });
  });

  list = asyncHandler(async (_req, res) => {
    const events = await this.events.listUpcoming();
    res.json({ events: events.map(toEventDto) });
  });

  search = asyncHandler(async (_req, res) => {
    const { items, total, page, limit, totalPages } = await this.events.search(res.locals.query);
    res.json({ events: items.map(toEventDto), total, page, limit, totalPages });
  });

  update = asyncHandler(async (req, res) => {
    const event = await this.events.update(req.params.id as string, req.body);
    res.json({ event: toEventDto(event) });
  });

  remove = asyncHandler(async (req, res) => {
    await this.events.delete(req.params.id as string);
    res.status(204).send();
  });

  addSeats = asyncHandler(async (req, res) => {
    const event = await this.events.addSeats(req.params.id as string, req.body.seats);
    res.json({ event: toEventDto(event) });
  });
}
