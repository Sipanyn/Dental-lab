# Dental Lab Project

## Tech Stack
- Frontend: React + TypeScript + Vite + React Router
- Backend: NestJS + Prisma + PostgreSQL
- Auth: JWT + Refresh Token

## Project Structure
- `src/public/` — public pages (no auth required)
- `src/dentist/` — dentist panel (role: DENTIST)
- `src/technician/` — technician panel (role: TECHNICIAN)
- `src/admin/` — admin panel (role: ADMIN)
- `src/shared/` — shared components, hooks, types, API client

## Domain Model
Read `docs/domain-model.md` for roles, entities, and order status flow.
All order status transitions must follow the allowed transitions table in that file.

## Commands
- Frontend dev: `npm run dev` (port 5173)
- Backend dev: `npm run start:dev` (port 3000)
- Prisma migrate: `npx prisma migrate dev`
- Prisma generate: `npx prisma generate`

## Rules
- Never modify `.env` files or commit secrets
- All API endpoints must check role and ownership (see domain-model.md)
- Order status changes must write to `OrderStatusLog`
- Use Prisma for all database access, no raw SQL
- Frontend: named exports only, no default exports
