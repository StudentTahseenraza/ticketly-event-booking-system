# Ticketly — Event Ticket Booking System

A full-stack event ticket booking platform developed as a **Test-Driven Development (TDD) engineering kata**. Ticketly allows users to discover upcoming events, book tickets, manage reservations, and access printable QR-based e-tickets. Administrators can manage events, monitor bookings, and track revenue through an analytics dashboard.

The project focuses on clean architecture, reliable booking operations, concurrency safety, maintainable code, and a responsive user experience.

**Live Demo:** Not deployed  
**Backend API:** Not deployed

**Local Demo Admin:** `admin@example.com`  
**Password:** Use the password configured in `backend/.env` for the seed script.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Tech Stack & Technologies](#TechStack&Technologies)
- [Architecture and Engineering Decisions](#architecture-and-engineering-decisions)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [API Documentation](#api-documentation)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Three-Day Development Approach](#three-day-development-approach)
- [AI-Assisted Development and Reflection](#ai-assisted-development-and-reflection)
- [Known Limitations and Trade-offs](#known-limitations-and-trade-offs)
- [Project Structure](#project-structure)

---

## Overview

Ticketly is designed around two primary roles:

**Users**
- Register and authenticate securely.
- Discover, search, and filter upcoming events.
- Book multiple tickets while viewing the total price.
- View booking history and booking statistics.
- Cancel eligible reservations.
- Save events to a wishlist.
- Access booking confirmation and printable QR e-tickets.

**Administrators**
- Create, update, and manage events.
- Add seats to existing events.
- View revenue and ticket sales analytics.
- Identify top-performing events.
- View event-specific customer bookings.
- Export booking information as CSV.

The system emphasizes correctness in critical booking operations, particularly preventing overselling when multiple users attempt to reserve the remaining seats simultaneously.

---

## Key Features

### 1. Authentication and Authorization
- User registration and login using JWT authentication.
- Password hashing with bcrypt.
- Role-based access control: `USER` and `ADMIN`.
- Admin accounts are provisioned through the seed script.
- Rate limiting on authentication endpoints.

### 2. Event Discovery and Browsing
- Browse upcoming events.
- Search by event name, venue, and category.
- Filter by date and price range.
- Sort by event date, ticket price, and available seats.
- Removable filter chips and live result counts.
- Grid and list display modes.
- Pagination with Load More / infinite scrolling.
- Event details dialog with optional description and poster image.

### 3. Ticket Booking
- Book multiple tickets in one request.
- Calculate the live booking total.
- Atomically reserve available seats.
- Prevent overselling under concurrent requests.
- Store booking details, including ticket quantity and price snapshots.
- Generate unique booking references.

### 4. Booking Management and E-Tickets
- View personal booking history.
- Booking statistics and status-based tabs.
- Cancel eligible bookings before the event starts.
- Prevent duplicate cancellations.
- Display booking confirmation.
- Generate printable e-tickets containing QR codes.

### 5. Wishlist and Availability
- Save and remove favourite events.
- Support idempotent wishlist operations.
- Identify saved events that were previously sold out but have become available again.
- Display a Back in Stock indicator in the application.

*Availability notifications are currently in-app; email and push notifications are not implemented.*

### 6. Admin Dashboard
- Revenue analytics.
- Total tickets sold and booking statistics.
- Top five events.
- Event-wise booking management.
- Customer booking information.
- CSV export with spreadsheet-formula neutralization.

### 7. User Experience
- Responsive layouts for desktop and mobile.
- Dark mode using CSS theme variables.
- Mobile bottom navigation.
- Accessible interactions and consistent theme styling.

---

## Tech Stack & Technologies

| Category | Technologies & Frameworks |
|---|---|
| Runtime | Node.js |
| Programming Languages | TypeScript, JavaScript |
| Backend Framework | Express.js 5 |
| Frontend Library | React 19 |
| Frontend Build Tool | Vite 6 |
| Styling Framework | Tailwind CSS 4 |
| Routing | React Router 7 |
| Database | MongoDB |
| ODM | Mongoose |
| Validation | Zod |
| Authentication & Security | JWT, bcryptjs, Helmet, CORS |
| API Protection | express-rate-limit |
| QR Code Generation | qrcode |
| Backend Testing | Jest, Supertest, ts-jest |
| Frontend Testing | Vitest, React Testing Library, jsdom |
| Code Coverage | Jest Coverage, Vitest Coverage (V8) |
| Development & Infrastructure | Docker, Docker Compose, npm |
| Code Quality | ESLint |

### Architecture
- **Backend:** REST API with a layered architecture (Routes → Controllers → Services → Repositories).
- **Frontend:** Component-based React application with TypeScript.
- **Database:** MongoDB with Mongoose models and repository-based data access.
- **Testing:** Backend unit/integration testing and frontend component testing.


### Backend request flow

`Routes → Controllers → Services → Repositories → MongoDB`

| Layer | Responsibility |
|---|---|
| Routes | Define API endpoints and middleware |
| Controllers | Handle HTTP requests and responses |
| Services | Implement business rules and validation |
| Repositories | Encapsulate database operations |
| Models | Define MongoDB document structures |

### Important engineering decisions

**1. Atomic seat reservation**

The booking service uses a conditional MongoDB update that checks:

- Sufficient seats are available.
- The event has not started.

The seat update happens atomically. If the booking record cannot be created afterward, the reserved seats are returned.

This prevents two concurrent requests from successfully reserving the same remaining seats.

**2. Concurrency testing**

A concurrency test sends 20 parallel booking requests against an event with only five available seats. This validates that the system does not oversell tickets.

**3. Injectable Clock**

An injectable `Clock` abstraction is used for time-dependent business rules. This makes event-start and cancellation rules deterministic and easier to test.

**4. Unique event codes**

Event codes are protected by a unique MongoDB index. Duplicate-key errors are translated into an appropriate HTTP `409 Conflict` response.

**5. Safe cancellation**

Cancellation uses an atomic `CONFIRMED → CANCELLED` status transition. Only one simultaneous cancellation request can successfully change the booking state.

**6. Price snapshots**

Each booking stores the ticket price at the time of purchase. Historical booking totals therefore remain independent of later event price changes.

**7. Consistent API errors**

API errors follow a predictable structure:

`{ "error": { "code": "...", "message": "...", "details": {} } }`

---

## Getting Started

### Prerequisites

- Node.js 20+ (Node.js 22 recommended).
- npm.
- Docker Desktop, or a MongoDB Atlas connection string.
- Git.

### 1. Clone the repository

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd <PROJECT_DIRECTORY>
```

### 2. Start MongoDB

```bash
docker compose up -d
```

### 3. Configure and start the backend

```bash
cd backend

cp .env.example .env

npm install

npm run seed

npm run dev
```

Backend runs at:

`http://localhost:4000`

The seed script creates the demo administrator and sample events. It is designed to be safe to rerun.

### 4. Configure and start the frontend

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

Frontend runs at:

`http://localhost:5173`

The frontend uses the Vite development proxy for `/api` requests, so `VITE_API_URL` can remain empty during local development.

### Windows PowerShell note

If `cp` is unavailable in your environment, use:

```powershell
Copy-Item .env.example .env
```

---

## Environment Configuration

Create `backend/.env` using `backend/.env.example`.

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used for signing JWTs; use at least 32 characters |
| `JWT_EXPIRES_IN` | JWT lifetime, e.g. `1d` |
| `CORS_ORIGIN` | Allowed frontend origins |
| `TRUST_PROXY` | Number of trusted reverse proxies |
| `ADMIN_EMAIL` | Administrator email used by the seed script |
| `ADMIN_PASSWORD` | Administrator password used by the seed script |

For local development, MongoDB can use:

```env
MONGO_URI=mongodb://localhost:27017/ticketly
```

For production, configure a secure MongoDB Atlas connection string and strong secrets.

**Security:** Never commit `.env` files or production credentials to GitHub. Keep only `.env.example` in the repository.

Frontend configuration (`frontend/.env`):

```env
VITE_API_URL=
```

For production, set this to the deployed backend API origin.

---

## API Documentation

All routes except authentication endpoints and the health endpoint require:

```http
Authorization: Bearer <JWT_TOKEN>
```

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |

### Events

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/events` | User |
| GET | `/api/events/search` | User |
| POST | `/api/events` | Admin |
| PUT | `/api/events/:id` | Admin |
| DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/add-seats` | Admin |
| POST | `/api/events/:id/book` | User |

Event search supports:

- `name`, `venue`, `category`
- `startDate`, `endDate`
- `minPrice`, `maxPrice`
- `sortBy=date|price|seats`
- `order=asc|desc`
- `page`, `limit`

Default page size is 12; maximum page size is 100.

The search response contains:

```json
{
  "events": [],
  "total": 0,
  "page": 1,
  "limit": 12,
  "totalPages": 0
}
```

### Bookings

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/bookings/me` | User |
| POST | `/api/bookings/:id/cancel` | Booking owner |

### Wishlist

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/wishlist` | User |
| PUT | `/api/wishlist/:eventId` | User |
| DELETE | `/api/wishlist/:eventId` | User |

Wishlist save and remove operations are idempotent.

### Admin

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/admin/stats` | Admin |
| GET | `/api/admin/events/:id/bookings` | Admin |

Admin statistics include revenue, tickets sold, booking counts, upcoming events, and the top five events.

Event booking management returns customer and booking information for the selected event.

---

## Testing and Quality Assurance

Testing is organized into backend and frontend suites.

### Backend

- Jest for unit and integration testing.
- Supertest for HTTP endpoint testing.
- MongoDB-backed tests.
- Business-rule validation.
- Booking and cancellation behavior.
- Concurrent booking scenarios.

### Frontend

- Vitest for test execution.
- React Testing Library for component behavior.
- UI interaction and application behavior tests.

### Run tests

Backend:

```bash
cd backend
npm run test:coverage
```

Frontend:

```bash
cd frontend
npm run test:coverage
```

Backend tests require a running MongoDB instance and use the `ticketing_test` database.

### Test results

Update this table using the actual generated coverage reports before submission.

| Suite | Tests passed | Statement coverage | Branch coverage |
|---|---:|---:|---:|
| Backend | `<N>` | `<X%>` | `<X%>` |
| Frontend | `<N>` | `<X%>` | `<X%>` |

Detailed reports:

- `docs/test-report.txt`
- `docs/frontend-test-report.txt`

---

## Three-Day Development Approach

The project was completed through a focused three-day development cycle, using an iterative approach to requirements analysis, implementation, testing, and refinement.

### Day 1 — Requirements, Architecture and Core Backend

**Focus:** Understand the requirements and establish the foundation.

- Analysed the assignment requirements and divided them into functional and technical tasks.
- Planned the backend architecture, API structure, database models, and user roles.
- Set up the Node.js, TypeScript, Express, and MongoDB environment.
- Implemented authentication and role-based authorization.
- Developed event management and core booking functionality.
- Worked on repository and service separation.
- Started writing and running backend tests for important business rules.

**Primary outcome:** A working backend foundation with authentication, event operations, and ticket booking.

### Day 2 — Frontend and Extended Functionality

**Focus:** Connect the application and implement the main user workflows.

- Developed the React and TypeScript frontend.
- Integrated authentication and event APIs.
- Implemented event discovery, search, filters, sorting, and pagination.
- Added booking flows, booking history, and cancellation.
- Developed wishlist and availability indicators.
- Implemented admin dashboard analytics and event-wise booking management.
- Added responsive layouts, dark mode, and mobile navigation.

**Primary outcome:** A connected full-stack application with user and administrator workflows.

### Day 3 — Reliability, Testing and Refinement

**Focus:** Validate critical behavior and improve the final product.

- Worked on atomic seat reservation and concurrent booking safety.
- Added booking confirmation and printable QR e-tickets.
- Implemented CSV export and additional admin functionality.
- Expanded backend and frontend tests.
- Ran the application locally and verified important user workflows.
- Investigated and fixed integration and UI issues.
- Reviewed environment configuration, error handling, and documentation.
- Prepared the repository and project documentation for submission.

**Primary outcome:** A more complete and tested application, with documented engineering decisions and known limitations.

---

## AI-Assisted Development and Reflection

AI tools were used as development assistants throughout the three-day implementation process. The objective was to accelerate development while understanding, integrating, and validating the resulting implementation.

### Tools Used

- **ChatGPT:** Requirements analysis, architecture discussions, implementation guidance, debugging, and documentation.
- **Other AI coding tools:** `<Add the exact tools you actually used, if applicable>`.

### How AI Assisted the Development

**1. Requirements analysis and planning**

I used AI to break down the assignment into smaller implementation tasks, identify important user flows, and review possible architectural approaches.

This helped me prioritize core booking correctness, role-based access, and testability before adding extended features.

**2. Architecture and implementation support**

AI assisted with discussing the layered backend architecture, API design, database responsibilities, and frontend component structure.

I used these discussions to guide implementation and understand how different application layers should interact.

**3. Coding and debugging**

AI was used to assist with implementation ideas, code changes, error analysis, and debugging across the frontend and backend.

I reviewed the suggested changes, integrated them into the project, and adjusted solutions when they did not match the existing application structure or requirements.

**4. Testing and validation**

AI helped identify useful test scenarios, especially around booking limits, cancellation rules, and concurrent seat reservations.

I ran the test suites and used the resulting failures and application behavior to investigate and correct issues.

**5. UI refinement and documentation**

AI also helped review UI consistency, responsive behavior, dark-mode styling, project documentation, and Git commit descriptions.

### What I Did Myself

My role was not limited to generating code. I was responsible for:

- Understanding the assignment and deciding what needed to be implemented.
- Setting up the development environment and project structure.
- Integrating frontend and backend functionality.
- Running the application locally and configuring MongoDB.
- Executing tests and investigating failures.
- Manually checking important user and admin workflows.
- Reviewing implementation decisions and documenting trade-offs.
- Preparing the final repository and submission.

### Reflection

Using AI made it possible to move through requirements analysis, implementation, debugging, and documentation more efficiently within a three-day development window.

However, AI-generated suggestions were not treated as automatically correct. They needed to be reviewed against the existing codebase, tested, and adjusted where necessary.

One of the most important engineering areas was booking concurrency. A booking system cannot rely only on frontend checks to prevent overselling. The actual reservation must be protected at the database level.

This project reinforced the importance of separating business logic from database access, testing critical edge cases, and documenting trade-offs instead of presenting an implementation as perfect.

**My main takeaway:** AI can accelerate software development, but reliable engineering still requires understanding the code, validating behavior, and taking responsibility for technical decisions.

### AI Contribution Transparency

- AI-assisted commits include the appropriate `Co-authored-by` trailer where required.
- The complete, unedited AI conversation history is maintained in the [`prompts/`](prompts/) directory.
- AI tools and their contributions are identified honestly.
- Test results and implementation claims are based on actual project outputs.

---

## Known Limitations and Trade-offs

The following limitations are documented intentionally.

| Area | Current limitation | Possible improvement |
|---|---|---|
| Cancellation | Booking status changes before seats are returned; these are not one transaction | Use MongoDB replica-set transactions |
| Rate limiting | Counters are stored in process memory | Use Redis for multi-instance deployments |
| JWT storage | Tokens are stored in `localStorage` | Consider httpOnly cookies with CSRF protection |
| Event deletion | Events with confirmed bookings cannot be deleted | Introduce an event archival workflow |
| Admin event list | Displays upcoming events only | Add historical event management |
| Date filters | Search date filters use UTC days | Add explicit timezone-aware filtering |
| Event images | Images are provided through HTTP/HTTPS URLs | Add managed image uploads |
| Availability notifications | In-app indicators only | Add email or push notifications |
| CSV export | Generated in the browser from the admin bookings list | Consider server-side export for large datasets |

These are known trade-offs rather than hidden implementation assumptions.

---

## Project Structure

```text
ticketly/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── repositories/
│   │   ├── models/
│   │   └── ...
│   ├── .env.example
│   └── package.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── context/
│   │   ├── services/
│   │   └── ...
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── screenshots/
│   ├── test-report.txt
│   └── frontend-test-report.txt
│
├── prompts/
│   └── AI-assisted development conversation history
│
├── docker-compose.yml
└── README.md
```

*The directory names above are representative; adjust them if your actual repository structure differs.*

---

## Future Improvements

Potential next steps include:

- MongoDB transactions for atomic booking cancellation and seat restoration.
- Redis-backed rate limiting.
- Secure cookie-based authentication.
- Email and push notifications.
- Managed event poster uploads.
- Historical event management for administrators.
- More extensive end-to-end and load testing.
- Production deployment with monitoring and logging.

---

## Conclusion

Ticketly demonstrates a full-stack approach to building an event booking application, with particular attention to layered architecture, role-based access, atomic booking operations, test coverage, and user experience.

The goal was not simply to build a working interface, but to understand and implement the engineering decisions that make a booking system reliable, maintainable, and extensible.

**Built as a TDD-focused engineering project with AI-assisted development and hands-on validation.**
