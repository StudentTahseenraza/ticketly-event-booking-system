const priceFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const dateTimeFormat = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

export const formatPrice = (amount: number): string => (amount === 0 ? 'Free' : priceFormat.format(amount));

export const formatDateTime = (iso: string): string => dateTimeFormat.format(new Date(iso));

/** Same rounding as the API, so the total shown equals the total stored. */
export const calculateTotal = (unitPrice: number, tickets: number): number =>
  Math.round(unitPrice * tickets * 100) / 100;

const pad = (n: number): string => String(n).padStart(2, '0');

/** ISO instant -> value for <input type="datetime-local"> (local time, no zone). */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** <input type="datetime-local"> value (interpreted as local time) -> ISO instant with zone. */
export const fromLocalInputValue = (value: string): string => new Date(value).toISOString();
