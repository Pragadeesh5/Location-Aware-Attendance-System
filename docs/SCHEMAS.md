# Database schemas

| Collection | Fields | Indexes |
| --- | --- | --- |
| users | name, normalized email, bcrypt passwordHash, student/admin role, timestamps | Unique email |
| venues | name, latitude, longitude, radiusM, archivedAt, timestamps | archivedAt + name |
| sessions | title, venueId, venueSnapshot, startsAt, endsAt, captured studentIds, createdBy, timestamps | venueId + startsAt; startsAt + _id; studentIds + startsAt |
| attendances | sessionId, studentId, latitude, longitude, accuracyM, distanceM, markedAt | Unique studentId + sessionId; sessionId + markedAt |
| reminderruns | sessionId, requestedBy, requestedAt, recipients, completedAt | Unique sessionId; completedAt + requestedAt |
| ratecounters | hashed bucket key, count, expiresAt | Unique _id; TTL expiresAt |

Recipient fields are studentId, name, email, state, claimedAt, finishedAt, and errorCode. States are queued, sending, sent, failed, skipped, and unknown.

The MVP embeds a maximum 5,000-person roster and reminder recipients. This allows atomic creation of each roster and each reminder run on a standalone MongoDB database. Large multi-department deployments should use dedicated enrollment and recipient collections plus a queue such as BullMQ.

Absence is calculated from the captured roster minus recorded attendance. A session with no students reports zero percent. Registrations after session creation do not change its denominator.

The API initializes unique indexes before listening. Existing data with duplicates must be cleaned before adding these indexes during a migration. This is a fresh-project schema; it does not modify any existing college database.
