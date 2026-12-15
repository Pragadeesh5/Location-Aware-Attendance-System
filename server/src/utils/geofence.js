import { ApiError } from './errors.js';
export function haversineMeters(lat1, lng1, lat2, lng2) {
  const radians = degrees => degrees * Math.PI / 180;
  const value = Math.sin(radians(lat2 - lat1) / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(radians(lng2 - lng1) / 2) ** 2;
  return 6371000 * 2 * Math.asin(Math.sqrt(Math.min(1, Math.max(0, value))));
}
export function checkReading(session, reading, now = new Date()) {
  if (now < session.startsAt || now >= session.endsAt) {
    throw new ApiError(409, 'SESSION_NOT_ACTIVE', 'This session is not open.', {
      startsAt: session.startsAt, endsAt: session.endsAt
    });
  }
  if (reading.accuracyM > 100) {
    throw new ApiError(422, 'POOR_ACCURACY', `Your location accuracy is ${Math.round(reading.accuracyM)} m. We need 100 m or better. Please retry.`);
  }
  const venue = session.venueSnapshot;
  const distance = haversineMeters(reading.latitude, reading.longitude, venue.latitude, venue.longitude);
  if (distance > venue.radiusM) {
    throw new ApiError(422, 'OUTSIDE_RADIUS', `You are ${Math.round(distance)} m away from ${venue.name}. Check in within ${venue.radiusM} m.`, {
      distanceM: Math.round(distance), radiusM: venue.radiusM, venueName: venue.name
    });
  }
  return distance;
}
