# What changed in this version

## Fix
- **Filters** now apply by themselves (category/dates/prices immediately, typed text 350 ms after you stop typing).
  The Search and Reset buttons still work. File: `frontend/src/components/SearchBar.tsx`.

## New: backend
| Area | Change |
|---|---|
| Events | optional `description` (max 2000) and `imageUrl` (http/https only); both returned by every event response |
| Search | `sortBy` (date, price, seats), `order`, `page`, `limit`; response is now `{ events, total, page, limit, totalPages }` |
| Bookings | `reference` (`TKT-XXXXXXXX`) on every booking response |
| Wishlist | `GET /api/wishlist`, `PUT/DELETE /api/wishlist/:eventId` (new `Wishlist` collection, unique per user+event) |
| Admin | `GET /api/admin/stats`, `GET /api/admin/events/:id/bookings` |
| Seed | demo events get descriptions; **re-running `npm run seed` adds a description to existing demo events that have none** (it never overwrites one) |

New backend test files: `events.details`, `events.sortPaging`, `wishlist`, `admin`, `bookings.reference`; `seed.test` extended.

## New: frontend
- Event details dialog with description (card → "View details"), optional description + image link in the admin form
- Poster on every card (image or category gradient), countdown ("Starts in 3 days")
- Active filter chips, result count, sort control, grid/list toggle (remembered), "Load more" with infinite scroll
- Heart / "Notify me" on cards, new **Saved** page, badge on the Saved tab
- Booking confirmation screen with a ticket and reference after booking
- E-ticket with QR code and **Print ticket** (My Bookings → View ticket)
- My Bookings: summary cards (total spent, tickets, upcoming, past) and tabs
- Admin: dashboard cards + top events, per-event **Bookings** list with **Export CSV**
- Dark mode toggle, mobile bottom tab bar

New frontend dependency: `qrcode` (+ `@types/qrcode`). Run `npm install` in `frontend`.

## Not included (were in the idea list but not requested in your last message)
Password reset / profile editing, booking confirmation emails, seat-hold expiry.

## Updated files for an existing checkout
Everything under `backend/src`, `backend/tests`, `frontend/src`, `frontend/package.json`, `frontend/index.html`, `README.md`.
