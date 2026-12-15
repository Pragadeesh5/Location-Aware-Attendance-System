# Security and practical limits

Browser GPS is a client-supplied signal. A user can override coordinates in DevTools, use mock-location software, or send a custom request. Haversine verification checks the supplied reading; it cannot establish that the device is physically present.

Indoor accuracy may exceed the 50 m lab radius. The requested 100 m accuracy threshold permits some readings whose uncertainty is larger than the allowed radius. Test inside the actual lab and choose a suitable threshold and radius with faculty approval.

## Implemented

- Server time windows, server distance calculation, positive accuracy validation, and a maximum accepted accuracy of 100 m.
- Student identity from a verified JWT; admin role checks on management/reporting endpoints.
- Bcrypt password hashes and a private admin invitation.
- httpOnly, SameSite Strict cookies, Secure in production, exact Origin checks on writes, and restricted credentialed CORS.
- Zod strict request schemas, MongoDB sanitization, escaped search expressions, Helmet, JSON body limits, and shared MongoDB rate limits.
- Unique database indexes for attendance and reminder runs.
- Minimal structured request logs. Passwords, cookies, invitation values, GPS payloads, and raw email bodies are not included in request logs.
- Environment-based secrets, development-only sample fixtures, and generic internal-error responses.
- Persistent background reminder jobs and explicit uncertain-delivery states.

## Hardening after the MVP

- Restrict registration to verified college email addresses or enrollment records. Public student registration currently permits anyone with the URL to join the shared cohort.
- Replace the shared admin invite with single-use, expiring invitations.
- Add a short-lived rotating QR/session code shown physically in the lab. Validate it on the server with the geofence and time window.
- Add optional privacy-conscious device/IP audit logging and flag unusual patterns, such as many accounts sharing readings within seconds. Review flags manually.
- For stronger assurance, combine faculty verification, managed devices, or campus network checks.
- Add token revocation or session records for immediate remote logout. Current JWTs expire after 30 minutes.
- Agree on a retention policy for location records, restrict database access, and protect backups.
- For larger enrollment, move rosters and reminder recipients into separate indexed collections and use BullMQ/Redis with provider-aware delivery reconciliation.
- Generate and commit dependency lockfiles, run dependency audits, and resolve findings before a real deployment.
- Keep host clocks synchronized when scaling across API instances.

Do not expose the development MongoDB or Mailpit services publicly. Configure trusted proxy hops for the actual hosting topology. Misconfigured proxy trust can weaken IP rate limiting.

Geolocation requires a secure browser context in production and explicit permission. Localhost is suitable for development. Phone testing against a plain HTTP LAN IP needs a proper HTTPS setup.

References:
- https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/getCurrentPosition
- https://developer.mozilla.org/en-US/docs/Web/API/GeolocationCoordinates/accuracy
