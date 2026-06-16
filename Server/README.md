# HouseHunt Backend

Professional Express, MongoDB, and JWT backend for the HouseHunt house rent app.

## Setup

```powershell
cd C:\Users\Dell\househunt\Server
npm.cmd install
copy .env.example .env
```

Update `.env` with your MongoDB URI and secure JWT/admin values.

```powershell
npm.cmd run seed:admin
npm.cmd run db:sync
npm.cmd run db:seed
npm.cmd run dev
```

Server runs on:

```text
http://localhost:8000
```

## Main Folders

```text
config/          MongoDB connection
controllers/     Business logic
middlewares/     Auth, upload, and error middleware
models/          Mongoose schemas
Routes/          API route files
uploads/         Property image uploads
scripts/         Utility scripts
```

## Public/User Routes

```text
POST   /api/users/register
POST   /api/users/login
GET    /api/users/properties
GET    /api/users/properties/:id
GET    /api/users/me
PUT    /api/users/me
POST   /api/users/properties/:propertyId/bookings
GET    /api/users/bookings/my
PATCH  /api/users/bookings/:bookingId/cancel
```

## Owner Routes

```text
GET     /api/owner/dashboard
GET     /api/owner/properties
GET     /api/owner/properties/:id
POST    /api/owner/properties
PUT     /api/owner/properties/:id
DELETE  /api/owner/properties/:id
GET     /api/owner/bookings
PATCH   /api/owner/bookings/:bookingId/status
```

## Admin Routes

```text
GET    /api/admin/dashboard
GET    /api/admin/users
PATCH  /api/admin/users/:userId/status
GET    /api/admin/properties
PATCH  /api/admin/properties/:propertyId/verify
GET    /api/admin/bookings
```

Protected routes require:

```text
Authorization: Bearer <jwt_token>
```

## Database

Default local database:

```text
mongodb://127.0.0.1:27017/househunt
```

Useful scripts:

```powershell
npm.cmd run db:sync      # creates and syncs MongoDB indexes
npm.cmd run db:seed      # seeds admin/owner/user, sample properties, and a booking
npm.cmd run seed:admin   # creates only an admin account from .env values
```

Before running `db:seed`, set `SEED_PASSWORD` in `.env` or pass it only for that command.
