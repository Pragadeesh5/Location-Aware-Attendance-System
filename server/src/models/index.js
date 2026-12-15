import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = name => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const userSchema = new Schema({
  name: { type: String, required: true }, email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, required: true, enum: ['student', 'admin'] }
}, { timestamps: true });
const venueFields = {
  name: { type: String, required: true }, latitude: { type: Number, required: true },
  longitude: { type: Number, required: true }, radiusM: { type: Number, required: true, default: 50 }
};
const venueSchema = new Schema({ ...venueFields, archivedAt: { type: Date, default: null } }, { timestamps: true });
venueSchema.index({ archivedAt: 1, name: 1 });
const sessionSchema = new Schema({
  title: { type: String, required: true }, venueId: ref('Venue'),
  venueSnapshot: new Schema(venueFields, { _id: false }),
  startsAt: { type: Date, required: true }, endsAt: { type: Date, required: true },
  studentIds: [{ type: Schema.Types.ObjectId, ref: 'User' }], createdBy: ref('User')
}, { timestamps: true });
sessionSchema.index({ venueId: 1, startsAt: -1 });
sessionSchema.index({ startsAt: -1, _id: -1 });
sessionSchema.index({ studentIds: 1, startsAt: -1 });
const attendanceSchema = new Schema({
  sessionId: ref('Session'), studentId: ref('User'),
  latitude: Number, longitude: Number, accuracyM: Number, distanceM: Number,
  markedAt: { type: Date, required: true }
});
attendanceSchema.index({ studentId: 1, sessionId: 1 }, { unique: true });
attendanceSchema.index({ sessionId: 1, markedAt: -1 });
const recipientSchema = new Schema({
  studentId: ref('User'), name: String, email: String,
  state: { type: String, enum: ['queued', 'sending', 'sent', 'failed', 'skipped', 'unknown'], default: 'queued' },
  claimedAt: Date, finishedAt: Date, errorCode: String
}, { _id: false });
const reminderSchema = new Schema({
  sessionId: { ...ref('Session'), unique: true }, requestedBy: ref('User'),
  requestedAt: { type: Date, default: Date.now }, recipients: [recipientSchema],
  completedAt: { type: Date, default: null }
});
reminderSchema.index({ completedAt: 1, requestedAt: 1 });
const rateSchema = new Schema({ _id: String, count: Number, expiresAt: Date });
rateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const User = model('User', userSchema);
export const Venue = model('Venue', venueSchema);
export const Session = model('Session', sessionSchema);
export const Attendance = model('Attendance', attendanceSchema);
export const ReminderRun = model('ReminderRun', reminderSchema);
export const RateCounter = model('RateCounter', rateSchema);
export async function initializeIndexes() {
  await Promise.all([User, Venue, Session, Attendance, ReminderRun, RateCounter].map(model => model.init()));
}
