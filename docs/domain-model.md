# Domain Model — Dental Laboratory

This document defines the domain model for the dental laboratory project.
Four main sections: roles & permissions, entities, order status flow, implementation notes.

---

## 1. Roles & Permissions

### 1.1 Roles

| Role | Identifier | Description |
|------|------------|-------------|
| Dentist | `DENTIST` | Create orders, view own orders, upload files, message the lab |
| Technician | `TECHNICIAN` | View assigned orders, update status, add technical notes |
| Lab Manager | `ADMIN` | Manage all orders, assign to technicians, manage users, manage portfolio |

### 1.2 Permission Matrix

| Operation | DENTIST | TECHNICIAN | ADMIN |
|-----------|---------|------------|-------|
| Create new order | ✅ | ❌ | ✅ |
| View own orders | ✅ | — | — |
| View assigned orders | — | ✅ | — |
| View all orders | ❌ | ❌ | ✅ |
| Assign order to technician | ❌ | ❌ | ✅ |
| Update order status | ❌ | ✅ (allowed transitions only) | ✅ |
| Upload file for order | ✅ (own order) | ✅ (own order) | ✅ |
| Add technical note | ❌ | ✅ | ✅ |
| Approve/reject try-in | ✅ (own order) | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| Manage portfolio | ❌ | ❌ | ✅ |
| View portfolio (public) | ✅ | ✅ | ✅ |
| Messaging / tickets | ✅ | ✅ | ✅ |

### 1.3 Data Ownership Rules

- **Dentist** can only see orders where `dentistId == user.id`.
- **Technician** can only see orders where `technicianId == user.id`.
- **Admin** has access to all orders.
- Uploaded files are only accessible to the order owner, the assigned technician, and the admin.

---

## 2. Entities

### 2.1 User

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID (PK) | Unique identifier |
| `email` | String (unique) | Login email |
| `passwordHash` | String | Hashed password |
| `role` | Enum(`DENTIST`, `TECHNICIAN`, `ADMIN`) | User role |
| `fullName` | String | Full name |
| `phone` | String (nullable) | Phone number |
| `clinicName` | String (nullable) | Clinic name (dentist only) |
| `isActive` | Boolean (default true) | Active status |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Relations:**
- `User (DENTIST)` → one-to-many `Order` (orders created)
- `User (TECHNICIAN)` → one-to-many `Order` (orders assigned)
- `User` → one-to-many `OrderStatusLog` (status changes performed)
- `User` → one-to-many `OrderFile` (uploaded files)
- `User` → one-to-many `Message` (sent messages)

### 2.2 Order

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID (PK) | Unique identifier |
| `orderCode` | String (unique) | Human-readable tracking code (e.g. `ORD-2025-0001`) |
| `dentistId` | UUID (FK → User) | Dentist who created the order |
| `technicianId` | UUID (FK → User, nullable) | Assigned technician |
| `serviceType` | Enum(`ServiceType`) | Type of service |
| `status` | Enum(`OrderStatus`) | Current order status |
| `description` | Text (nullable) | Technical description from dentist |
| `priority` | Enum(`LOW`, `NORMAL`, `HIGH`) | Priority (default: NORMAL) |
| `dueDate` | DateTime (nullable) | Expected delivery date |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

**Relations:**
- `Order` → many `OrderFile` (attachments)
- `Order` → many `OrderStatusLog` (status history)
- `Order` → many `Message` (order-related messages)

**Indexes:**
- `dentistId` (for dentist order queries)
- `technicianId` (for technician order queries)
- `status` (for status filtering)
- `orderCode` (unique)

### 2.3 OrderFile

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID (PK) | Unique identifier |
| `orderId` | UUID (FK → Order) | Related order |
| `uploadedById` | UUID (FK → User) | Uploader |
| `fileUrl` | String | File URL in storage |
| `fileName` | String | Original file name |
| `fileType` | String | MIME type (e.g. `image/png`, `application/pdf`) |
| `fileSize` | Int | Size in bytes |
| `category` | Enum(`IMPRESSION`, `SCAN`, `PHOTO`, `PROGRESS`, `FINAL`) | File category |
| `createdAt` | DateTime | Upload timestamp |

**Delete behavior:** `ON DELETE CASCADE` from `Order` side (deleting an order deletes its files — but in practice orders should be soft-deleted, not hard-deleted).

### 2.4 OrderStatusLog

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID (PK) | Unique identifier |
| `orderId` | UUID (FK → Order) | Related order |
| `fromStatus` | Enum(`OrderStatus`, nullable) | Previous status (null on order creation) |
| `toStatus` | Enum(`OrderStatus`) | New status |
| `changedById` | UUID (FK → User) | User who made the change |
| `note` | Text (nullable) | Change description |
| `createdAt` | DateTime | Change timestamp |

**Delete behavior:** `ON DELETE RESTRICT` — logs must not be lost when an order is deleted (for audit purposes). In practice, orders are never hard-deleted.

### 2.5 PortfolioItem

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID (PK) | Unique identifier |
| `title` | String | Portfolio item title |
| `description` | Text (nullable) | Description |
| `imageUrl` | String | Main image URL |
| `beforeImageUrl` | String (nullable) | Before image (optional) |
| `category` | Enum(`ServiceType`) | Service category |
| `isPublished` | Boolean (default true) | Visible on public site |
| `createdById` | UUID (FK → User) | Admin who created it |
| `createdAt` | DateTime | Creation timestamp |
| `updatedAt` | DateTime | Last update timestamp |

### 2.6 Message

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID (PK) | Unique identifier |
| `orderId` | UUID (FK → Order, nullable) | Related order (optional) |
| `senderId` | UUID (FK → User) | Sender |
| `receiverId` | UUID (FK → User) | Receiver |
| `body` | Text | Message body |
| `isRead` | Boolean (default false) | Read status |
| `createdAt` | DateTime | Sent timestamp |

### 2.7 Enums

```prisma
enum Role {
  DENTIST
  TECHNICIAN
  ADMIN
}

enum ServiceType {
  FULL_DENTURE
  PARTIAL_DENTURE
  CROWN_BRIDGE
  IMPLANT
  ORTHODONTICS
  CAD_CAM
}

enum OrderStatus {
  PENDING_ASSIGNMENT
  ASSIGNED
  IN_PROGRESS
  TRY_IN
  APPROVED
  NEEDS_REVISION
  DELIVERED
  CANCELLED
}

enum Priority {
  LOW
  NORMAL
  HIGH
}

enum FileCategory {
  IMPRESSION
  SCAN
  PHOTO
  PROGRESS
  FINAL
}
```

---

## 3. Order Status Flow

### 3.1 Status Diagram

```
                    ┌─────────────────────┐
                    │ PENDING_ASSIGNMENT  │
                    └──────────┬──────────┘
                               │ Admin assigns
                               ▼
                    ┌─────────────────────┐
                    │     ASSIGNED        │
                    └──────────┬──────────┘
                               │ Technician starts
                               ▼
                    ┌─────────────────────┐
                    │    IN_PROGRESS      │
                    └──────────┬──────────┘
                               │ Technician ready for try-in
                               ▼
                    ┌─────────────────────┐
                    │      TRY_IN         │
                    └──────┬───────┬──────┘
                           │       │
              Dentist approves │     │ Dentist rejects
                           ▼       ▼
              ┌────────────────┐  ┌─────────────────────┐
              │   APPROVED     │  │   NEEDS_REVISION    │
              └───────┬────────┘  └──────────┬──────────┘
                      │                      │
                      │ Admin delivers       │ Technician restarts
                      ▼                      ▼
              ┌────────────────┐  ┌─────────────────────┐
              │   DELIVERED    │  │    IN_PROGRESS      │
              └────────────────┘  └─────────────────────┘
```

### 3.2 Allowed Transitions Table

| From Status | To Status | Who | Description |
|-------------|-----------|-----|-------------|
| `PENDING_ASSIGNMENT` | `ASSIGNED` | ADMIN | Assign to technician |
| `PENDING_ASSIGNMENT` | `CANCELLED` | ADMIN / DENTIST | Cancel order |
| `ASSIGNED` | `IN_PROGRESS` | TECHNICIAN | Start work |
| `ASSIGNED` | `CANCELLED` | ADMIN | Cancel |
| `IN_PROGRESS` | `TRY_IN` | TECHNICIAN | Ready for try-in |
| `TRY_IN` | `APPROVED` | DENTIST / ADMIN | Approve try-in |
| `TRY_IN` | `NEEDS_REVISION` | DENTIST / ADMIN | Needs revision |
| `NEEDS_REVISION` | `IN_PROGRESS` | TECHNICIAN | Restart work |
| `APPROVED` | `DELIVERED` | ADMIN | Final delivery |
| Any status (except `DELIVERED` and `CANCELLED`) | `CANCELLED` | ADMIN | Cancel |

### 3.3 Status Rules

- **`PENDING_ASSIGNMENT`**: Initial status of every new order. `technicianId` must be `null`.
- **`ASSIGNED`**: `technicianId` must be set.
- **`IN_PROGRESS`**: The technician must be the assigned one (`technicianId == user.id`).
- **`TRY_IN`**: Only the assigned technician can move the order to this status.
- **`APPROVED` / `NEEDS_REVISION`**: Only the order's dentist or an admin.
- **`DELIVERED`**: Final successful status. Cannot be changed (except by admin).
- **`CANCELLED`**: Final status. Cannot be changed.

### 3.4 Change Logging

Every status transition **must** create a record in `OrderStatusLog` with:
- `fromStatus` (previous status)
- `toStatus` (new status)
- `changedById` (user who performed the change)
- `note` (optional — description)
- `createdAt` (timestamp)

These logs are **never deleted** and are used for audit and for displaying the timeline in the dentist panel.

---

## 4. Implementation Notes

- **Authentication**: JWT + Refresh Token. Short-lived access token (15 min), long-lived refresh token (7 days).
- **Access control**: In NestJS, use `@Roles()` decorator + `RolesGuard`. Also check data ownership in services.
- **Validation**: DTOs with `class-validator` and `class-transformer`.
- **File storage**: S3-compatible (MinIO / R2 / AWS S3). Upload via signed URL or through the backend.
- **Migrations**: Prisma Migrate. Schema changes with `prisma migrate dev` in development and `prisma migrate deploy` in production.
- **Soft delete**: For `Order` and `User`, prefer soft delete (`isActive` or `deletedAt`) instead of hard delete.
