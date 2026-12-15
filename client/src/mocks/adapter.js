import { AxiosError } from 'axios';
const venueId = '111111111111111111111111';
const sessionId = '222222222222222222222222';
const studentId = '333333333333333333333333';
const sampleVenue = { id: venueId, name: 'PTC Lab (sample location)', latitude: 13.0827, longitude: 80.2707, radiusM: 50 };
let venues = [sampleVenue];
let sessions = [{
  id: sessionId, title: 'PTC Lab - Sample practical session', venueId,
  venueSnapshot: { ...sampleVenue }, startsAt: new Date(Date.now() - 1800000).toISOString(),
  endsAt: new Date(Date.now() + 3600000).toISOString(), state: 'active', myAttendance: null
}];
let user = null;
let marked = false;
let reminder = { sessionId, state: 'idle', total: 0, queued: 0, sending: 0, sent: 0, failed: 0, skipped: 0, unknown: 0, requestedAt: null, completedAt: null };
const sampleStudent = { studentId, name: 'Sample Student', email: 'student@example.test' };
const identifier = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), value => value.toString(16).padStart(2, '0')).join('');
function list(items, config) {
  const page = Number(config.params?.page || 1);
  const limit = Number(config.params?.limit || 20);
  const q = (config.params?.q || '').toLowerCase();
  const filtered = items.filter(item => !q || JSON.stringify(item).toLowerCase().includes(q));
  return { data: filtered.slice((page - 1) * limit, page * limit), meta: { page, limit, total: filtered.length, totalPages: Math.ceil(filtered.length / limit) } };
}
export async function mockAdapter(config) {
  await new Promise(resolve => setTimeout(resolve, 150));
  const method = config.method.toLowerCase();
  const path = config.url;
  const input = typeof config.data === 'string' ? JSON.parse(config.data) : config.data || {};
  function response(data, status = 200) { return { data, status, statusText: 'OK', headers: {}, config }; }
  function fail(status, code, message) {
    throw new AxiosError(message, 'ERR_BAD_RESPONSE', config, null, response({ error: { code, message } }, status));
  }
  if (path === '/auth/login' || path === '/auth/register') {
    user = { id: studentId, name: input.name || 'Preview User', email: input.email, role: input.role || (input.email.startsWith('admin') ? 'admin' : 'student') };
    return response({ data: user });
  }
  if (path === '/auth/logout') { user = null; return response(null, 204); }
  if (!user) return fail(401, 'UNAUTHENTICATED', 'Please sign in.');
  if (path === '/auth/me') return response({ data: user });
  if (path === '/venues' && method === 'get') return response(list(venues, config));
  if (path === '/venues' && method === 'post') {
    const item = { ...input, id: identifier() };
    venues.push(item); return response({ data: item }, 201);
  }
  if (path.startsWith('/venues/')) {
    const id = path.split('/')[2];
    const item = venues.find(item => item.id === id);
    if (method === 'delete') { venues = venues.filter(item => item.id !== id); return response(null, 204); }
    Object.assign(item, input);
    return response({ data: item });
  }
  if (path === '/sessions' && method === 'get') {
    let items = sessions.map(item => ({ ...item, myAttendance: marked ? { markedAt: new Date().toISOString(), distanceM: 12 } : null }));
    if (config.params?.state) items = items.filter(item => item.state === config.params.state);
    return response(list(items, config));
  }
  if (path === '/sessions' && method === 'post') {
    const item = { ...input, id: identifier(), venueSnapshot: venues.find(item => item.id === input.venueId), state: 'upcoming', myAttendance: null };
    sessions.push(item); return response({ data: item }, 201);
  }
  const parts = path.split('/');
  const id = parts[2];
  const action = parts[3];
  if (action === 'summary') return response({ data: { totalStudents: 2, presentCount: marked ? 2 : 1, absentCount: marked ? 0 : 1, attendancePercentage: marked ? 100 : 50 } });
  if (action === 'present') return response(list([
    { studentId: '444444444444444444444444', name: 'Sample Attendee', email: 'attendee@example.test', markedAt: new Date().toISOString(), distanceM: 8, accuracyM: 12 },
    ...(marked ? [{ ...sampleStudent, markedAt: new Date().toISOString(), distanceM: 12, accuracyM: 20 }] : [])
  ], config));
  if (action === 'absentees') return response(list(marked ? [] : [sampleStudent], config));
  if (action === 'attendance') {
    marked = true;
    return response({ data: { id: identifier(), sessionId: id, status: 'PRESENT', distanceM: 12, markedAt: new Date().toISOString() } }, 201);
  }
  if (action === 'reminders') {
    if (method === 'post') reminder = { ...reminder, state: 'completed', total: 1, sent: 1, requestedAt: new Date().toISOString(), completedAt: new Date().toISOString() };
    return response({ data: reminder });
  }
  const item = sessions.find(item => item.id === id);
  if (!item) return fail(404, 'NOT_FOUND', 'Sample session not found.');
  if (method === 'delete') { sessions = sessions.filter(item => item.id !== id); return response(null, 204); }
  if (method === 'patch') {
    Object.assign(item, input);
    item.venueSnapshot = venues.find(venue => venue.id === item.venueId) || item.venueSnapshot;
  }
  return response({ data: item });
}
