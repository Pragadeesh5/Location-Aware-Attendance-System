import { Attendance, User } from '../models/index.js';
import { get } from './sessions.js';
import { ApiError } from '../utils/errors.js';
import { checkReading } from '../utils/geofence.js';
import { literalSearch, pagination } from '../utils/data.js';
export async function mark(sessionId, user, input) {
  const session = await get(sessionId, user);
  const existing = await Attendance.findOne({ sessionId, studentId: user._id });
  if (existing) throw new ApiError(409, 'ALREADY_MARKED', 'Attendance already marked.', { markedAt: existing.markedAt });
  const markedAt = new Date();
  const distanceM = checkReading(session, input, markedAt);
  try {
    return await Attendance.create({ sessionId, studentId: user._id, ...input, distanceM, markedAt });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const original = await Attendance.findOne({ sessionId, studentId: user._id });
    throw new ApiError(409, 'ALREADY_MARKED', 'Attendance already marked.', { markedAt: original?.markedAt });
  }
}
export async function summary(sessionId, user) {
  const session = await get(sessionId, user);
  const presentCount = await Attendance.countDocuments({ sessionId });
  const totalStudents = session.studentIds.length;
  return { totalStudents, presentCount, absentCount: totalStudents - presentCount, attendancePercentage: totalStudents ? Number((100 * presentCount / totalStudents).toFixed(2)) : 0 };
}
export async function list(sessionId, user, query, present) {
  const session = await get(sessionId, user);
  const records = await Attendance.find({ sessionId }).lean();
  const byStudent = new Map(records.map(record => [String(record.studentId), record]));
  const filter = { _id: { $in: session.studentIds.filter(id => byStudent.has(String(id)) === present) } };
  if (query.q) {
    const expression = literalSearch(query.q);
    filter.$or = [{ name: expression }, { email: expression }];
  }
  const { page, limit } = query;
  const [students, total] = await Promise.all([
    User.find(filter).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter)
  ]);
  return {
    data: students.map(student => {
      const row = { studentId: String(student._id), name: student.name, email: student.email };
      if (present) {
        const record = byStudent.get(String(student._id));
        Object.assign(row, { markedAt: record.markedAt, distanceM: record.distanceM, accuracyM: record.accuracyM });
      }
      return row;
    }),
    meta: pagination(page, limit, total)
  };
}
