import { z } from 'zod';

// Whole number >= 1. Whether enough seats exist is a business rule checked atomically in the service.
export const bookTicketsSchema = z.object({
  tickets: z.number().int('Tickets must be a whole number').min(1, 'Book at least 1 ticket').max(1_000_000),
});
