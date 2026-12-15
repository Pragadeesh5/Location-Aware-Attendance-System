# REST API contract

Base path is `/api/v1`. Authentication is an httpOnly JWT cookie. Axios sends credentials. All mutating requests must carry the configured frontend Origin. Browser requests provide it automatically. CLI clients must set it explicitly.

Success bodies use `{ "data": ... }`. Lists also include `meta: {page, limit, total, totalPages}`. Errors use `{ "error": { "code", "message", "details"? } }`. IDs are MongoDB ObjectId strings. Times are ISO 8601 with an offset and are stored in UTC. The UI displays local time; reminder emails use Asia/Kolkata.

All list APIs accept `page=1` and `limit=20`, with a maximum limit of 100. Table search uses `q` and applies before pagination. Summary totals are unaffected by table search.

| Method | Path | Role | Body / query | Success |
| --- | --- | --- | --- | --- |
| GET | /health | Public | — | 200 status/database; failure returns non-2xx |
| POST | /auth/register | Public | name, email, password, role?, adminInvite? | 201 UserPublic, auth cookie |
| POST | /auth/login | Public | email, password | 200 UserPublic, auth cookie |
| GET | /auth/me | Both | — | 200 UserPublic |
| POST | /auth/logout | Public/idempotent | Empty | 204, clears cookie |
| POST | /venues | Admin | name, latitude, longitude, radiusM? | 201 Venue |
| GET | /venues | Admin | page, limit, q? | 200 Venue[] and meta |
| GET | /venues/:id | Admin | — | 200 Venue |
| PATCH | /venues/:id | Admin | Editable venue fields | 200 Venue |
| DELETE | /venues/:id | Admin | — | 204, archived |
| POST | /sessions | Admin | title, venueId, startsAt, endsAt | 201 Session; registered students captured |
| GET | /sessions | Both | page, limit, state?, venueId? | 200 Session[] and meta |
| GET | /sessions/:id | Both | — | 200 Session |
| PATCH | /sessions/:id | Admin | title?, venueId?, startsAt?, endsAt? | 200 Session, future sessions only |
| DELETE | /sessions/:id | Admin | — | 204, future sessions only |
| POST | /sessions/:id/attendance | Student | latitude, longitude, accuracyM | 201 id, sessionId, status, distanceM, markedAt |
| GET | /sessions/:id/summary | Admin | — | 200 totalStudents, presentCount, absentCount, attendancePercentage |
| GET | /sessions/:id/present | Admin | page, limit, q? | 200 PresentRow[] and meta |
| GET | /sessions/:id/absentees | Admin | page, limit, q? | 200 StudentRow[] and meta |
| POST | /sessions/:id/reminders | Admin | Empty | 202 new run or 200 existing ReminderStatus |
| GET | /sessions/:id/reminders | Admin | — | 200 ReminderStatus |

Students can access only sessions whose captured roster includes them.

## Shared response types

```json
{
  "UserPublic": {"id": "ObjectId", "name": "Student Name", "email": "student@example.test", "role": "student"},
  "Venue": {"id": "ObjectId", "name": "PTC Lab", "latitude": 13.0, "longitude": 80.0, "radiusM": 50, "archivedAt": null},
  "Session": {"id": "ObjectId", "title": "PTC Lab Practical", "venueId": "ObjectId", "venueSnapshot": {"name": "PTC Lab", "latitude": 13.0, "longitude": 80.0, "radiusM": 50}, "startsAt": "2026-12-15T10:00:00.000Z", "endsAt": "2026-12-15T11:00:00.000Z", "state": "active", "myAttendance": null},
  "StudentRow": {"studentId": "ObjectId", "name": "Student Name", "email": "student@example.test"},
  "PresentRow": {"studentId": "ObjectId", "name": "Student Name", "email": "student@example.test", "markedAt": "2026-12-15T10:03:00.000Z", "distanceM": 12.4, "accuracyM": 15},
  "ReminderStatus": {"sessionId": "ObjectId", "state": "processing", "total": 10, "queued": 5, "sending": 2, "sent": 3, "failed": 0, "skipped": 0, "unknown": 0, "requestedAt": "2026-12-15T10:10:00.000Z", "completedAt": null}
}
```

Coordinates above are sample payloads. Configure the actual lab coordinates in the application.

Session state is upcoming, active, or closed. Student session responses include myAttendance as null or an object containing markedAt and distanceM. Admin responses omit myAttendance. Internal roster IDs and password hashes are not returned.

## Errors used by the UI

| HTTP | Code | Meaning |
| --- | --- | --- |
| 400 | VALIDATION_ERROR | Invalid or unexpected input fields |
| 400 | INVALID_SESSION_TIME | Start must be future and end must follow start |
| 401 | UNAUTHENTICATED | Missing or expired cookie |
| 401 | INVALID_CREDENTIALS | Login failed |
| 403 | FORBIDDEN | Role does not allow this action |
| 403 | INVALID_INVITE | Invalid admin invitation |
| 403 | INVALID_ORIGIN | Origin failed CSRF check |
| 403 | NOT_ON_ROSTER | Student is outside the session roster |
| 404 | SESSION_NOT_FOUND / VENUE_NOT_FOUND | Missing resource |
| 409 | DUPLICATE | Email or other unique record already exists |
| 409 | ALREADY_MARKED | Attendance exists; details includes markedAt |
| 409 | SESSION_NOT_ACTIVE | Session has not opened or has closed |
| 409 | SESSION_LOCKED | Session cannot be changed or deleted |
| 409 | SESSION_NOT_STARTED | Reminder cannot start before opening |
| 422 | POOR_ACCURACY | Accuracy exceeds 100 meters |
| 422 | OUTSIDE_RADIUS | Reading is outside the venue radius |
| 429 | RATE_LIMITED | Retry after the Retry-After interval |
| 500 | INTERNAL_ERROR | Generic failure; details logged server-side |

NoSQL operator objects fail typed validation. Search terms are escaped as literal strings before being used in regular expressions.
