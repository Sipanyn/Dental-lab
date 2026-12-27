# Dental Lab Project

Dental Laboratory Management System — a role-based web app for dentists, technicians, and lab admins to manage orders, files, portfolio items, and messaging.

## Tech Stack

- **Frontend:** React + TypeScript + Vite + React Router + Tailwind CSS
- **Backend:** NestJS + Prisma + PostgreSQL
- **Auth:** JWT + Refresh Token rotation
- **Port 5173** (frontend) / **Port 3000** (backend)

## Project Structure

```
dental-lab/
├── AGENTS.md
├── docs/
│   └── domain-model.md      # roles, entities, order status flow, transitions
├── backend/                 # NestJS + Prisma API (port 3000)
│   ├── prisma/schema.prisma
│   ├── src/
│   │   ├── app.module.ts
│   │   ├── main.ts
│   │   ├── auth/            # JWT + refresh token auth
│   │   ├── common/          # guards, decorators, filters, Prisma service
│   │   ├── orders/          # orders + status transitions + logs
│   │   ├── order-files/     # file attachments
│   │   ├── users/           # user management
│   │   ├── portfolio/       # public portfolio items
│   │   └── messages/        # order messaging
│   └── .env.example
└── frontend/                # React SPA (port 5173)
    ├── src/
    │   ├── public/          # Login, Register (no auth)
    │   ├── dentist/         # DENTIST panel
    │   ├── technician/      # TECHNICIAN panel
    │   ├── admin/           # ADMIN panel
    │   └── shared/          # api client, hooks, types, components
```

## Domain Model Summary

### Roles
| Role | Identifier | Description |
|------|-----------|-------------|
| Dentist | `DENTIST` | Create orders, view own orders, upload files, approve/reject try-in |
| Technician | `TECHNICIAN` | View assigned orders, update status, add technical notes |
| Lab Manager | `ADMIN` | Manage all orders, assign technicians, manage users, manage portfolio |

### Entities
- **User** — account with `email`, `fullName`, `role`, `clinicName`, `phone`
- **Order** — `orderCode`, `dentistId`, `technicianId`, `serviceType`, `status`, `priority`, `description`, `dueDate`
- **OrderFile** — attachments (`fileUrl`, `category`, `uploadedBy`)
- **OrderStatusLog** — immutable audit trail of every status change
- **PortfolioItem** — public lab work showcase
- **Message** — order-related messaging between users

### Order Status Flow

```
PENDING_ASSIGNMENT --(admin assigns)--> ASSIGNED --(tech starts)--> IN_PROGRESS --(tech ready)--> TRY_IN
                                                        │                                        │
                                                        │                               dentist approves/rejects
                                                        ▼                                        ▼
                                                     CANCELLED                             APPROVED <--> NEEDS_REVISION --(tech restarts)--> IN_PROGRESS
                                                                                                │
                                                                                                ▼ (admin delivers)
                                                                                            DELIVERED (terminal)
```

Every status transition is validated against the allowed-transitions table in `docs/domain-model.md` and writes an `OrderStatusLog` record.

## Prerequisites

- Node.js >= 20
- PostgreSQL database

## Setup

### 1. Clone and install

```bash
git clone https://github.com/Sipanyn/Dental-lab.git
cd Dental-lab
npm install          # installs root workspace scripts
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment (backend)

Copy the example file and fill in your values. **Never commit `.env`.**

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` with your database URL, JWT secrets, and CORS origin.

### 3. Database

```bash
# backend/
npx prisma generate
npx prisma migrate dev
```

### 4. Run

From the repo root:

```bash
# frontend (port 5173)
npm run dev

# backend (port 3000), in another terminal
npm run start:dev
```

Backend API docs available at `http://localhost:3000/api/docs`.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Frontend dev server (port 5173) |
| `npm run start:dev` | Backend dev server (port 3000) |
| `npx prisma migrate dev` | Create and apply a Prisma migration |
| `npx prisma generate` | Generate Prisma Client |
| `npx prisma studio` | Open Prisma Studio |

## API Endpoints (auth required unless noted)

### Auth (`/api/auth`)
- `POST /register` — public
- `POST /login` — public
- `POST /refresh` — public (refresh token rotation)
- `POST /logout`
- `GET /me`

### Users (`/api/users`)
- `GET /` — ADMIN only
- `GET /:id` — self or ADMIN
- `PATCH /:id` — self or ADMIN
- `DELETE /:id` — ADMIN only

### Orders (`/api/orders`)
- `GET /` — filtered by role/ownership
- `GET /:id` — owner, assignee, or ADMIN
- `POST /` — DENTIST or ADMIN
- `PATCH /:id` — owner, assignee, or ADMIN
- `PATCH /:id/status` — role-validated transition + OrderStatusLog
- `DELETE /:id` — ADMIN only

### Order Files (`/api/order-files`)
- `GET /order/:orderId`
- `POST /`
- `DELETE /:id`

### Portfolio (`/api/portfolio`)
- `GET /` — public (published items)
- `GET /admin` — ADMIN only
- `POST /admin` — ADMIN only
- `PATCH /admin/:id` — ADMIN only
- `DELETE /admin/:id` — ADMIN only

### Messages (`/api/messages`)
- `GET /order/:orderId`
- `GET /me`
- `POST /`
- `PATCH /:id/read`

## Rules

- Never modify `.env` files or commit secrets
- All API endpoints check role **and** ownership
- Order status changes write to `OrderStatusLog`
- Use Prisma for all database access (no raw SQL)
- Frontend: **named exports only**, no default exports

## License

Private project.
