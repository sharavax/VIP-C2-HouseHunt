# HouseHunt Client

React frontend for the HouseHunt rental platform.

## Setup

```powershell
cd C:\Users\Dell\househunt\Client
npm.cmd install
npm.cmd run dev
```

The app runs at:

```text
http://localhost:5173
```

The frontend API base is configured in `.env`:

```text
VITE_API_BASE=http://localhost:8000/api
```

## Main Areas

- Public home and property browsing
- Renter dashboard, favorites, bookings, reviews
- Owner dashboard, property creation, property management, booking approvals
- Admin dashboard, users, properties, bookings, verification

## Backend

Run the backend from:

```powershell
cd C:\Users\Dell\househunt\Server
npm.cmd run dev
```
