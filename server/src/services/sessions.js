import { Session, User, Attendance } from '../models/index.js';
import { ApiError } from '../utils/errors.js';
import { serialize, pagination } from '../utils/data.js';
import { snapshot } from './venues.js';
function validateDates(startsAt, endsAt) {
  if (new Date(startsAt) <= new Date() || new Date(endsAt) <= new Date(startsAt)) {
    throw new ApiError(400, 'INVALID_SESSION_TIME', 'Choose a future start time and an end time after it.');
  }
}
export async function create(input, user) {
  validateDates(input.startsAt, input.endsAt);
  const venueSnapshot = await snapshot(input.venueId);
  const students = await User.find({ role: 'student' }).select('_id').limit(5001);
  if (students.length > 5000) throw new ApiError(400, 'ROSTER_TOO_LARGE', 'This MVP supports up to 5,000 students per session.');
  return Session.create({ ...input, venueSnapshot, studentIds: students.map(student => student._id), createdBy: user._id });
}
export async function get(id, user) {
  const session = await Session.findById(id);
  if (!session) throw new ApiError(404, 'SESSION_NOT_FOUND', 'Session was not found.');
  if (user.role === 'student' && !session.studentIds.some(studentId => studentId.equals(user._id))) {
    throw new ApiError(403, 'NOT_ON_ROSTER', "You aren't registered for this session. Contact your lab admin.");
  }
  return session;
}
export async function update(id, input, user) {
  const session = await get(id, user);
  if (session.startsAt <= new Date()) throw new ApiError(409, 'SESSION_LOCKED', 'This session has already opened.');
  validateDates(input.startsAt ?? session.startsAt, input.endsAt ?? session.endsAt);
  const changes = { ...input };
  if (input.venueId) changes.venueSnapshot = await snapshot(input.venueId);
  const updated = await Session.findOneAndUpdate(
    { _id: id, __v: session.__v, startsAt: { $gt: new Date() } },
    { $set: changes, $inc: { __v: 1 } }, { new: true }
  );
  if (!updated) throw new ApiError(409, 'SESSION_LOCKED', 'Session opened or changed. Refresh and retry.');
  return updated;
}
export async function remove(id) {
  const deleted = await Session.findOneAndDelete({ _id: id, startsAt: { $gt: new Date() } });
  if (!deleted) throw new ApiError(409, 'SESSION_LOCKED', 'Only an existing future session can be deleted.');
}
export function response(session, attendance = null, student = false) {
  const result = serialize(session);
  delete result.studentIds;
  const now = Date.now();
  result.state = now < new Date(result.startsAt).getTime() ? 'upcoming' : now >= new Date(result.endsAt).getTime() ? 'closed' : 'active';
  if (student) result.myAttendance = attendance ? { markedAt: attendance.markedAt, distanceM: attendance.distanceM } : null;
  return result;
}
export async function detail(id, user) {
  const session = await get(id, user);
  const record = user.role === 'student' ? await Attendance.findOne({ sessionId: id, studentId: user._id }) : null;
  return response(session, record, user.role === 'student');
}
export async function list(user, query) {
  const { page, limit, state, venueId } = query;
  const filter = {};
  const now = new Date();
  if (user.role === 'student') filter.studentIds = user._id;
  if (venueId) filter.venueId = venueId;
  if (state === 'upcoming') filter.startsAt = { $gt: now };
  if (state === 'active') Object.assign(filter, { startsAt: { $lte: now }, endsAt: { $gt: now } });
  if (state === 'closed') filter.endsAt = { $lte: now };
  const [items, total] = await Promise.all([
    Session.find(filter).sort({ startsAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit),
    Session.countDocuments(filter)
  ]);
  const records = user.role === 'student' ? await Attendance.find({ studentId: user._id, sessionId: { $in: items.map(item => item._id) } }) : [];
  const bySession = new Map(records.map(record => [String(record.sessionId), record]));
  return { data: items.map(item => response(item, bySession.get(String(item._id)), user.role === 'student')), meta: pagination(page, limit, total) };
}
