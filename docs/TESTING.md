# Testing checklist

## Automated commands

```bash
cd server
npm install
npm test
npm run test:integration
cd ../client
npm install
npm run build
```

Unit tests cover the Haversine formula, antimeridian distance, exact radius behavior, accuracy cutoff, and session boundaries. Integration tests exercise the real Express routes against an isolated MongoDB, including role denial, malicious origins, validation, concurrent duplicate check-ins, summary/list results, and concurrent reminder claims. They use a fake SMTP transport.

## Chrome DevTools Sensors

Use only your development or authorized test environment.

1. Create a test venue with known coordinates, such as latitude 13.0827 and longitude 80.2707, radius 50 m. These are sample coordinates.
2. Register students before creating a session. Start it shortly in the future.
3. Sign in as a student in a separate browser profile.
4. Open DevTools, press Ctrl+Shift+P, search for Show Sensors, and open the Sensors panel.
5. Select a custom location. Enter the same latitude and longitude as the test venue.
6. Allow location permission and press Mark attendance. Confirm PRESENT.
7. Use a new session or another student for subsequent tests because duplicates are intentionally rejected.
8. Increase latitude by 0.001 while keeping longitude fixed. This is approximately 111 m away. Confirm OUTSIDE_RADIUS.
9. Select Location unavailable to test the unavailable message. Block location in site settings to test permission denied.
10. Restore the browser location settings after testing.

Chrome's Sensors interface may not expose horizontal accuracy directly. To test poor accuracy, use the request below from the student application's DevTools console, replacing SESSION_ID with an authorized active test session.

```js
await fetch('/api/v1/sessions/SESSION_ID/attendance', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ latitude: 13.0827, longitude: 80.2707, accuracyM: 150 })
}).then(async response => ({ status: response.status, body: await response.json() }));
```

Expect 422 POOR_ACCURACY. This demonstration also shows why browser coordinates alone cannot prove physical presence.

## Manual acceptance

- [ ] Student and admin registration/login succeed. A wrong admin invitation fails.
- [ ] Duplicate email is rejected, case-insensitively.
- [ ] Logged-out requests fail and expired sessions return to login.
- [ ] Students cannot create venues, read admin reports, or mark for someone else.
- [ ] Empty, string-valued, negative accuracy, out-of-range, and operator-object inputs fail.
- [ ] Check-ins before opening and at/after closing fail.
- [ ] Same student submitting twice creates one record.
- [ ] Two concurrent submissions create exactly one record.
- [ ] A newly registered student does not change an existing roster.
- [ ] Venue updates do not change an existing session's geofence.
- [ ] Future sessions can be edited/deleted. Open and closed sessions cannot.
- [ ] Present + absent equals total students. An empty roster shows zero percent.
- [ ] Table search, pagination, and empty results work.
- [ ] Browser location denial, timeout, unavailable reading, and insecure context show understandable messages.
- [ ] Check on a physical phone at the actual lab over HTTPS. Indoor GPS performance can differ from DevTools.
- [ ] Queue reminders and inspect the Mailpit inbox. Each recipient gets their own message.
- [ ] Repeated reminder requests return the existing run.
- [ ] A student who checks in before the worker claims them is skipped.
- [ ] Stop and restart the worker. Queued recipients resume.
- [ ] An abandoned sending record becomes unknown after ten minutes and is not resent automatically.
- [ ] SMTP rejection shows failed. Network ambiguity shows unknown.
- [ ] Rate limits return 429 and Retry-After. The student UI waits before retry.
- [ ] Refresh a nested frontend route. The SPA fallback loads.
- [ ] Logout, back navigation, and role redirects work.
- [ ] UI works at a narrow mobile width and supports keyboard navigation.

For a clean new demonstration, create a new session. Avoid altering historical attendance records simply to repeat a demo.
