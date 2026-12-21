# BloodBridge REST API

Base URL: `http://localhost:5001/api` in local development.

All responses are JSON unless noted (CSV exports return `text/csv`). Successful responses generally include `success: true`; errors use:

```json
{
  "success": false,
  "status": "fail",
  "message": "Human-readable explanation",
  "details": [{ "field": "pincode", "message": "Enter a valid 6-digit PIN code" }]
}
```

## Authentication

Protected endpoints require:

```http
Authorization: Bearer <JWT>
```

A token is returned by `POST /auth/register` and `POST /auth/login`. Roles are `donor`, `requester`, and `admin`. Missing tokens return `401`; insufficient role returns `403`.

Rate limits: **800 requests / 15 min** for `/api`, and **40 requests / 15 min** for `/api/auth`. Exceeding a limit returns `429`.

## Public endpoints

### `GET /health`

_Local server only, outside `/api`._ Liveness check.

```json
{ "success": true, "status": "healthy", "uptime": 12.4 }
```

`GET /api/health` is also available.

### `GET /stats`

Public counters used by the landing page.

```json
{
  "success": true,
  "stats": {
    "registeredDonors": 24,
    "bloodRequests": 12,
    "livesConnected": 4,
    "successfulDonations": 9,
    "verifiedDonors": 18,
    "totalUsers": 40
  },
  "availabilityByGroup": { "O+": 6, "B+": 3 }
}
```

### `GET /donors`

Search donors. Public and safe — no phone, email, or address is returned.

| Query | Type | Notes |
| --- | --- | --- |
| `bloodGroup` | string | One of `A+ A- B+ B- AB+ AB- O+ O-`. |
| `availability` | string | `true`, `false`, or `all`. |
| `pincode` | string | Exactly 6 digits, first digit 1–9. |
| `page` | integer | ≥ 1. |
| `limit` | integer | 1–100. |

```json
{
  "success": true,
  "results": [
    {
      "id": "...",
      "name": "Aarav Sharma",
      "bloodGroup": "O+",
      "city": "new delhi",
      "state": "delhi",
      "pincode": "110001",
      "isAvailable": true,
      "verificationStatus": "verified",
      "totalDonations": 4
    }
  ],
  "pagination": { "page": 1, "limit": 6, "total": 1, "pages": 1 }
}
```

### `GET /donors/recent`

Recently registered donors for the homepage spotlight. Returns the four newest public-safe donor summaries and never includes phone, email, or address.

```json
{
  "success": true,
  "donors": [
    {
      "id": "...",
      "name": "Aarav Sharma",
      "bloodGroup": "O+",
      "city": "new delhi",
      "state": "delhi",
      "isAvailable": true,
      "verificationStatus": "verified",
      "joinedAt": "2026-12-19T08:30:00.000Z"
    }
  ]
}
```

### `GET /donors/:id`

Public-safe donor detail. Accepts an optional bearer token but never exposes contact details here.

### `GET /requests/public`

Recent pending requests, with contact fields omitted.

| Query | Type | Notes |
| --- | --- | --- |
| `page`, `limit` | integer | Pagination. |

### `GET /requests/track/:requestId`

Track by human-readable ID such as `BB-2026-ACFB84`. Case-insensitive. Returns status, hospital, blood group, units, urgency, location, timestamps, and `statusHistory`. Contact person/number are **never** included.

### `POST /contact`

Save a contact message. The message is stored, delivered as an in-app notification to every active admin, and emailed to admin addresses when SMTP is configured.

```json
{
  "name": "Riya Kapoor",
  "email": "riya@example.in",
  "subject": "Question about donating",
  "message": "I would like to know how often I can donate safely."
}
```

Returns `201` with `{ "success": true, "message": "Your message has been received." }`.

### `GET /testimonials`

Public feed of **approved** community stories, newest first. Only safe fields are returned.

| Query | Type | Notes |
| --- | --- | --- |
| `limit` | integer | Optional; clamped to 1–20 (default 6). |

```json
{
  "success": true,
  "results": [
    {
      "id": "...",
      "name": "Aarav Sharma",
      "role": "donor",
      "quote": "Donating felt simple and the team kept me informed throughout.",
      "createdAt": "2026-12-19T10:00:00.000Z"
    }
  ]
}
```

No testimonials are seeded or invented: an empty `results` array is returned until members submit stories and an admin approves them.

## Authentication endpoints

### `POST /auth/register`

| Field | Required | Rules |
| --- | --- | --- |
| `name` | yes | 2–80 chars. |
| `email` | yes | Valid email, normalized to lowercase. |
| `phone` | yes | Exactly 10 digits. |
| `password` | yes | ≥ 8 chars with uppercase, lowercase and a number. |
| `confirmPassword` | no | Must match `password` when supplied. |
| `role` | no | `donor` or `requester` (default `requester`). |
| `state`, `city`, `pincode`, `bloodGroup`, `dateOfBirth`, `consent` | no | Used to prefill a donor profile. |

Returns `201` with `success`, `message`, `token`, `user`, and `donor` (`null` unless a profile was created).

### `POST /auth/login`

```json
{ "email": "aarav.sharma@example.in", "password": "Donor@123" }
```

Returns `200` with `token`, `user`, and `donor`. Wrong credentials return `401`.

### `GET /auth/me` 🔒

Returns the current `user` and their `donor` profile if any.

### `PATCH /auth/me` 🔒

Update `name` and/or `phone`.

### `POST /auth/change-password` 🔒

```json
{ "currentPassword": "oldPass@1", "newPassword": "newPass@2" }
```

Returns a fresh token; other devices must re-authenticate.

### `POST /auth/forgot-password`

Always returns `200` with the same message to avoid account enumeration. In development, when SMTP is not configured, the response includes `devResetLink` and the token is logged to the server console.

### `POST /auth/reset-password`

```json
{ "token": "hex-token-from-email", "password": "NewPass@123" }
```

Tokens are single-use and expire after `RESET_TOKEN_EXPIRES_MINUTES`. Reuse returns `400`.

### `POST /auth/logout`

Client-side token cleanup endpoint; returns `200`.

## Donor endpoints

### `GET /donors/me/profile` 🔒

Current user's donor profile.

### `POST /donors` 🔒

Create a donor profile. Only one profile per user.

```json
{
  "city": "New Delhi",
  "state": "Delhi",
  "pincode": "110001",
  "bloodGroup": "O+",
  "dateOfBirth": "1994-06-12",
  "gender": "male",
  "isAvailable": true,
  "contactConsent": true,
  "consent": true
}
```

`consent` must be `true`. Donors must be 18–70 years old. PIN code must be 6 digits. Returns `201`.

### `PUT /donors/:id` 🔒

Update your own profile, or any profile if you are an admin. Allowed fields: `bloodGroup`, `city`, `state`, `pincode`, `dateOfBirth`, `gender`, `address`, `lastDonationDate`, `isAvailable`, `contactConsent`, `totalDonations`, `verificationStatus` (admin).

### `PATCH /donors/availability` 🔒

```json
{ "isAvailable": false }
```

### `GET /donors/:id/contact` 🔒

Returns contact details only if the donor set `contactConsent: true`; otherwise `403`.

```json
{
  "success": true,
  "contact": { "name": "Aarav Sharma", "phone": "9876543210", "email": "aarav@example.in" }
}
```

### `POST /donors/:id/contact-request` 🔒

Sends an in-app notification to the donor without revealing contact details.

## Blood request endpoints

### `POST /requests` 🔒

```json
{
  "patientName": "Rohan Bhatt",
  "bloodGroup": "O+",
  "unitsRequired": 2,
  "hospitalName": "Fortis Hospital",
  "city": "New Delhi",
  "state": "Delhi",
  "pincode": "110001",
  "requiredDate": "2026-12-20",
  "contactPerson": "Rahul Bhatt",
  "contactNumber": "9123456780",
  "emergencyLevel": "urgent",
  "additionalInformation": "Need before surgery."
}
```

`emergencyLevel` is `routine`, `urgent`, or `critical`. `requiredDate` cannot be in the past. Returns `201` with the request and `trackingId`. Matching available donors are notified in the database.

### `GET /requests` 🔒

Role-aware list. Query: `page`, `limit`, `status`, `bloodGroup`, `city`, `scope`.

`scope=mine` (default) shows your requests. `scope=received` shows your own plus pending requests matching your donor profile. Admins can use `scope=all`.

### `GET /requests/:id` 🔒

Full request detail for the owner, an admin, or a donor whose blood group and location match a pending request.

### `PUT /requests/:id` 🔒

Edit a `pending` request you own (or any request as admin).

### `PATCH /requests/:id/status` 🔒

```json
{ "status": "fulfilled", "note": "Donor confirmed at hospital." }
```

Statuses: `pending`, `contacted`, `fulfilled`, `cancelled`, `flagged`. Requesters may only set `cancelled` or `fulfilled`; admins may set any status.

## Testimonial endpoints 🔒

### `POST /testimonials` 🔒

Submit a story for moderation. Only `quote` is read from the request body — `name` and `role` are snapshotted from the authenticated user and client-supplied user fields are ignored.

```json
{ "quote": "I donated for the first time last month and the process was smooth." }
```

`quote` must be 10–500 characters after trimming/sanitizing. Returns `201` with the new story and `status: "pending"`. Active admins are notified in-app with a link to `/admin?tab=testimonials`; notification failures never block the submission.

### `GET /testimonials/mine` 🔒

Your own submissions (newest first), each with its moderation `status`.

## Notification endpoints 🔒

| Endpoint | Description |
| --- | --- |
| `GET /notifications` | List notifications and `unreadCount`. |
| `PATCH /notifications/:id/read` | Mark one as read. |
| `PATCH /notifications/read-all` | Mark all as read. |

## Admin endpoints 🔒👑

All require an authenticated user with role `admin`.

| Endpoint | Description |
| --- | --- |
| `GET /admin/dashboard` | Aggregated platform statistics and charts data. |
| `GET /admin/users?page=&limit=` | Paginated user list. |
| `GET /admin/donors?page=&limit=` | Paginated donor list. |
| `GET /admin/requests?page=&limit=` | Paginated request list. |
| `GET /admin/messages?page=&limit=&search=&isRead=` | Contact messages sent by visitors, with unread count. |
| `GET /admin/testimonials?page=&limit=&status=&search=` | Paginated story moderation queue, with `pendingCount`. `status` is `pending`, `approved`, or `rejected`; `search` matches name and quote. |
| `PATCH /admin/testimonials/:id` | Moderate a story with `{ "status": "approved" }` or `{ "status": "rejected" }`. Invalid IDs return `400`; unknown stories return `404`. |
| `PATCH /admin/messages/:id/read` | Mark a contact message as read. |
| `PATCH /admin/users/:id` | Update name, role, or active state. |
| `DELETE /admin/users/:id` | Remove a user and associated records. |
| `PATCH /admin/donors/:id` | Update donor fields including `verificationStatus`. |
| `PATCH /admin/requests/:id/status` | Set any request status. |
| `GET /admin/export?type=users\|donors\|requests` | Download a UTF-8 CSV (`text/csv`). |

`GET /admin/dashboard` also returns `stats.pendingTestimonials`, the number of stories awaiting moderation.

## Status codes

| Code | Meaning |
| --- | --- |
| `200` | Success. |
| `201` | Resource created. |
| `400` | Validation failure — see `details`. |
| `401` | Missing, invalid, or expired token / bad credentials. |
| `403` | Authenticated but not permitted, or consent not granted. |
| `404` | Route or resource not found. |
| `409` | Duplicate email or phone. |
| `429` | Rate limit exceeded. |
| `500` | Unexpected server error. |

## Privacy rules

1. Donor search and public donor detail exclude `address`, `phone`, and `email` at the query/projection level.
2. `GET /donors/:id/contact` requires authentication **and** explicit `contactConsent`.
3. Public request tracking and public request feeds exclude `contactPerson` and `contactNumber`.
4. Password hashes use `select: false` and are never serialized to responses.
5. Public testimonials expose only `id`, `name`, `role`, `quote`, and `createdAt`; `userId` and moderation status are never public.

## Quick cURL examples

```bash
API=http://localhost:5001/api

# Login
curl -s -X POST "$API/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"aarav.sharma@example.in","password":"Donor@123"}'

# Public donor search
curl -s "$API/donors?bloodGroup=O%2B&availability=true&limit=4"

# Track a request
curl -s "$API/requests/track/BB-2026-ACFB84"

# Approved community stories
curl -s "$API/testimonials?limit=6"

# Submit a story (requires a bearer token)
curl -s -X POST "$API/testimonials" \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"quote":"I donated for the first time last month and it was smooth."}'
```

For a full automated walkthrough, run `bash server/test/smoke.sh` while the API is running.
