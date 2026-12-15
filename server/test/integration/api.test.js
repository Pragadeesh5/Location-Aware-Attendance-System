import test from 'node:test';
import assert from 'node:assert/strict';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';

test('roles, geofence, uniqueness, roster, reminders and validation', async () => {
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    NODE_ENV: 'test', MONGODB_URI: mongo.getUri(), FRONTEND_ORIGIN: 'http://localhost:5173',
    JWT_SECRET: 'j'.repeat(64), ADMIN_INVITE: 'a'.repeat(64), RATE_LIMIT_SECRET: 'r'.repeat(64),
    SMTP_FROM: 'attendance@example.test'
  });
  const { app } = await import('../../src/app.js');
  const { connectDatabase } = await import('../../src/config/database.js');
  const { initializeIndexes, Session, ReminderRun, Attendance } = await import('../../src/models/index.js');
  const { processBatch } = await import('../../src/jobs/reminderProcessor.js');
  const { default: mongoose } = await import('mongoose');
  await connectDatabase();
  await initializeIndexes();
  const origin = 'http://localhost:5173';
  const admin = request.agent(app);
  const student = request.agent(app);
  const absentee = request.agent(app);
  const post = (agent, path, body) => agent.post('/api/v1' + path).set('Origin', origin).send(body);
  try {
    await post(admin, '/auth/register', { name: 'Admin', email: 'admin@example.test', password: 'TestPass123!', role: 'admin', adminInvite: 'a'.repeat(64) }).expect(201);
    await post(student, '/auth/register', { name: 'Student', email: 'student@example.test', password: 'TestPass123!' }).expect(201);
    await post(absentee, '/auth/register', { name: 'Absentee', email: 'absent@example.test', password: 'TestPass123!' }).expect(201);
    await post(student, '/venues', { name: 'Forbidden', latitude: 0, longitude: 0 }).expect(403);
    await admin.post('/api/v1/venues').set('Origin', 'https://evil.example').send({}).expect(403);
    await post(request(app), '/auth/register', { name: 'Intruder', email: 'intruder@example.test', password: 'TestPass123!', role: 'admin' }).expect(403);
    const venue = (await post(admin, '/venues', { name: 'PTC Lab', latitude: 0, longitude: 0, radiusM: 50 }).expect(201)).body.data;
    const session = (await post(admin, '/sessions', { title: 'Integration session', venueId: venue.id, startsAt: new Date(Date.now() + 60000).toISOString(), endsAt: new Date(Date.now() + 3600000).toISOString() }).expect(201)).body.data;
    const path = '/sessions/' + session.id;
    const reading = { latitude: 0, longitude: 0, accuracyM: 10 };
    await post(student, path + '/attendance', reading).expect(409);
    await Session.updateOne({ _id: session.id }, { $set: { startsAt: new Date(Date.now() - 60000) } });
    await post(student, path + '/attendance', { ...reading, studentId: '111111111111111111111111' }).expect(400);
    assert.equal((await post(student, path + '/attendance', { ...reading, accuracyM: 101 }).expect(422)).body.error.code, 'POOR_ACCURACY');
    assert.equal((await post(student, path + '/attendance', { ...reading, latitude: 0.01 }).expect(422)).body.error.code, 'OUTSIDE_RADIUS');
    const attempts = await Promise.all([post(student, path + '/attendance', reading), post(student, path + '/attendance', reading)]);
    assert.deepEqual(attempts.map(item => item.status).sort(), [201, 409]);
    assert.equal(await Attendance.countDocuments({ sessionId: session.id }), 1);
    await student.get('/api/v1' + path + '/summary').expect(403);
    const summary = (await admin.get('/api/v1' + path + '/summary').expect(200)).body.data;
    assert.deepEqual(summary, { totalStudents: 2, presentCount: 1, absentCount: 1, attendancePercentage: 50 });
    const list = (await admin.get('/api/v1' + path + '/absentees?q=absent&limit=1').expect(200)).body;
    assert.equal(list.meta.total, 1);
    assert.equal(list.data[0].email, 'absent@example.test');
    await admin.patch('/api/v1' + path).set('Origin', origin).send({ title: 'Change' }).expect(409);
    const runs = await Promise.all([post(admin, path + '/reminders', {}), post(admin, path + '/reminders', {})]);
    assert.deepEqual(runs.map(item => item.status).sort(), [200, 202]);
    assert.equal(await ReminderRun.countDocuments({ sessionId: session.id }), 1);
    let sent = 0;
    const transport = { sendMail: async mail => { sent++; return { accepted: [mail.to] }; } };
    await Promise.all([processBatch(transport), processBatch(transport)]);
    await processBatch(transport);
    assert.equal(sent, 1);
    const status = (await admin.get('/api/v1' + path + '/reminders').expect(200)).body.data;
    assert.equal(status.sent, 1);
    assert.equal(status.state, 'completed');
    await post(admin, path + '/reminders', {}).expect(200);
    await processBatch(transport);
    assert.equal(sent, 1);
    await admin.get('/api/v1/sessions/bad-id').expect(400);
    await post(request(app), '/auth/login', { email: { $ne: null }, password: 'wrong' }).expect(400);
  } finally {
    await mongoose.disconnect();
    await mongo.stop();
  }
});
