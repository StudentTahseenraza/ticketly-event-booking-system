/** Human-friendly booking reference derived from the booking id (no extra storage or migration). */
export const bookingReference = (bookingId: string): string => `TKT-${bookingId.slice(-8).toUpperCase()}`;
