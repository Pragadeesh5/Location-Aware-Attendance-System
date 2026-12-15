import { Attendance, ReminderRun, Session } from '../models/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
async function finish(runId, studentId, state, errorCode) {
  await ReminderRun.updateOne({ _id: runId, recipients: { $elemMatch: { studentId, state: 'sending' } } }, {
    $set: { 'recipients.$.state': state, 'recipients.$.finishedAt': new Date(), ...(errorCode ? { 'recipients.$.errorCode': errorCode } : {}) }
  });
}
async function sendRecipient(run, recipient, session, transporter) {
  const claimed = await ReminderRun.updateOne({
    _id: run._id, recipients: { $elemMatch: { studentId: recipient.studentId, state: 'queued' } }
  }, { $set: { 'recipients.$.state': 'sending', 'recipients.$.claimedAt': new Date() } });
  if (!claimed.modifiedCount) return;
  try {
    if (await Attendance.exists({ sessionId: session._id, studentId: recipient.studentId })) {
      await finish(run._id, recipient.studentId, 'skipped');
      return;
    }
    const when = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
    const info = await transporter.sendMail({
      from: env.SMTP_FROM, to: recipient.email,
      subject: ('Attendance reminder: ' + session.title).replace(/[\r\n]/g, ' '),
      messageId: '<' + run._id + '.' + recipient.studentId + '@attendance.local>',
      text: [
        'Hi ' + recipient.name + ',', '',
        'We have not recorded your attendance for "' + session.title + '".',
        'Venue: ' + session.venueSnapshot.name,
        'Starts: ' + when.format(session.startsAt) + ' IST',
        'Ends: ' + when.format(session.endsAt) + ' IST', '',
        'If the session is still open, please visit the lab and mark your attendance.',
        'If you already attended or need help, please contact your lab administrator.', '',
        'Thank you,', 'College Attendance Team'
      ].join('\n')
    });
    await finish(run._id, recipient.studentId, info.accepted?.length ? 'sent' : 'failed', info.accepted?.length ? undefined : 'SMTP_REJECTED');
  } catch (error) {
    const rejected = Number(error.responseCode) >= 400;
    await finish(run._id, recipient.studentId, rejected ? 'failed' : 'unknown', rejected ? 'SMTP_REJECTED' : 'DELIVERY_UNCONFIRMED');
    logger.warn({ runId: String(run._id) }, 'Reminder delivery did not complete');
  }
}
export async function processBatch(transporter) {
  const staleBefore = new Date(Date.now() - 600000);
  await ReminderRun.updateMany({
    completedAt: null, recipients: { $elemMatch: { state: 'sending', claimedAt: { $lt: staleBefore } } }
  }, { $set: {
    'recipients.$[recipient].state': 'unknown', 'recipients.$[recipient].finishedAt': new Date(), 'recipients.$[recipient].errorCode': 'WORKER_INTERRUPTED'
  } }, { arrayFilters: [{ 'recipient.state': 'sending', 'recipient.claimedAt': { $lt: staleBefore } }] });
  await ReminderRun.updateMany({
    completedAt: null, recipients: { $not: { $elemMatch: { state: { $in: ['queued', 'sending'] } } } }
  }, { $set: { completedAt: new Date() } });
  const run = await ReminderRun.findOne({ completedAt: null, 'recipients.state': 'queued' }).sort({ requestedAt: 1 });
  if (!run) return;
  const session = await Session.findById(run.sessionId);
  if (!session) {
    await ReminderRun.updateOne({ _id: run._id }, { $set: {
      'recipients.$[recipient].state': 'failed', 'recipients.$[recipient].errorCode': 'SESSION_MISSING', 'recipients.$[recipient].finishedAt': new Date()
    } }, { arrayFilters: [{ 'recipient.state': 'queued' }] });
    return;
  }
  const batch = run.recipients.filter(recipient => recipient.state === 'queued').slice(0, env.REMINDER_BATCH_SIZE);
  await Promise.all(batch.map(recipient => sendRecipient(run, recipient, session, transporter)));
}
