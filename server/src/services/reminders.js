import { User, Attendance, ReminderRun } from '../models/index.js';
import { get } from './sessions.js';
import { ApiError } from '../utils/errors.js';
export function status(run, sessionId) {
  const counts = { queued: 0, sending: 0, sent: 0, failed: 0, skipped: 0, unknown: 0 };
  for (const recipient of run?.recipients ?? []) counts[recipient.state]++;
  return { sessionId: String(sessionId), state: !run ? 'idle' : run.completedAt ? 'completed' : 'processing', total: run?.recipients.length ?? 0, ...counts, requestedAt: run?.requestedAt ?? null, completedAt: run?.completedAt ?? null };
}
export async function read(sessionId, user) {
  await get(sessionId, user);
  return status(await ReminderRun.findOne({ sessionId }), sessionId);
}
export async function queue(sessionId, user) {
  const session = await get(sessionId, user);
  let run = await ReminderRun.findOne({ sessionId });
  if (run) return { run, created: false };
  if (new Date() < session.startsAt) throw new ApiError(409, 'SESSION_NOT_STARTED', 'Reminders become available when the session starts.');
  const presentIds = await Attendance.distinct('studentId', { sessionId });
  const students = await User.find({ _id: { $in: session.studentIds, $nin: presentIds } });
  try {
    run = await ReminderRun.create({
      sessionId, requestedBy: user._id,
      recipients: students.map(student => ({ studentId: student._id, name: student.name, email: student.email })),
      completedAt: students.length ? null : new Date()
    });
    return { run, created: true };
  } catch (error) {
    if (error.code !== 11000) throw error;
    return { run: await ReminderRun.findOne({ sessionId }), created: false };
  }
}
