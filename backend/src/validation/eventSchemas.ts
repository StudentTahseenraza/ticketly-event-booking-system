import { z } from 'zod';
import { CATEGORIES } from '../models/Event';

// ISO 8601 date-time that MUST carry a timezone (Z or +05:30), so the server's own zone never matters.
const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

const dateTime = z
  .string()
  .regex(ISO_WITH_ZONE, 'Use an ISO 8601 date-time with a timezone, e.g. 2027-01-15T18:00:00Z')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date')
  .transform((s) => new Date(s));

const hasAtMostTwoDecimals = (n: number) => Math.abs(Math.round(n * 100) - n * 100) < 1e-6;

const isHttpUrl = (value: string): boolean => {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
};

const eventFields = {
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9][A-Z0-9-]{2,19}$/, 'Code must be 3-20 letters, digits or dashes'),
  name: z.string().trim().min(2, 'Name is required').max(100),
  venue: z.string().trim().min(2, 'Venue is required').max(100),
  category: z.enum(CATEGORIES),
  startsAt: dateTime,
  price: z.number().min(0).max(1_000_000).refine(hasAtMostTwoDecimals, 'Price can have at most 2 decimals'),
  // Both are optional; an empty string clears the value.
  description: z.string().trim().max(2000, 'Description can be at most 2000 characters').optional(),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === '' || isHttpUrl(v), 'Image must be an http(s) link')
    .optional(),
};

export const createEventSchema = z.object({
  ...eventFields,
  seatsAvailable: z.number().int().min(1, 'At least 1 seat').max(1_000_000),
});

export const updateEventSchema = z
  .object(eventFields)
  .partial() // zod strips seatsAvailable because it is not in eventFields
  .refine((body) => Object.keys(body).length > 0, { message: 'Provide at least one field to update' });

export const addSeatsSchema = z.object({
  seats: z.number().int().min(1, 'Add at least 1 seat').max(100_000),
});

// Query-string values arrive as strings; "?minPrice=" means "not provided", not 0.
const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema.optional());

const dateParam = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}(T.+)?$/, 'Use YYYY-MM-DD or an ISO date-time')
  .refine((s) => !Number.isNaN(Date.parse(s)), 'Invalid date');

export const searchQuerySchema = z
  .object({
    name: optional(z.string().trim().min(1).max(100)),
    venue: optional(z.string().trim().min(1).max(100)),
    category: optional(z.enum(CATEGORIES)),
    startDate: optional(dateParam),
    endDate: optional(dateParam),
    minPrice: optional(z.coerce.number().min(0)),
    maxPrice: optional(z.coerce.number().min(0)),
    sortBy: optional(z.enum(['date', 'price', 'seats'])),
    order: optional(z.enum(['asc', 'desc'])),
    page: optional(z.coerce.number().int().min(1)),
    limit: optional(z.coerce.number().int().min(1).max(100)),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not exceed maxPrice',
    path: ['minPrice'],
  });
