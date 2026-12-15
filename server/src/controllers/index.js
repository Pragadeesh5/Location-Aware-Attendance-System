import mongoose from 'mongoose';
import { cookieOptions } from '../config/env.js';
import { serialize } from '../utils/data.js';
import * as auth from '../services/auth.js';
import * as venues from '../services/venues.js';
import * as sessions from '../services/sessions.js';
import * as attendance from '../services/attendance.js';
import * as reminders from '../services/reminders.js';

export function health(req, res) {
  const up = mongoose.connection.readyState === 1;
  res.status(up ? 200 : 503).json({ data: { status: up ? 'ok' : 'unavailable', database: up ? 'up' : 'down' } });
}
export async function register(req, res) {
  const user = await auth.register(req.input);
  auth.setAuthCookie(res, user);
  res.status(201).json({ data: auth.publicUser(user) });
}
export async function login(req, res) {
  const user = await auth.login(req.input);
  auth.setAuthCookie(res, user);
  res.json({ data: auth.publicUser(user) });
}
export const me = (req, res) => res.json({ data: auth.publicUser(req.user) });
export function logout(req, res) {
  res.clearCookie('access_token', cookieOptions);
  res.status(204).end();
}
export async function listVenues(req, res) { res.json(await venues.list(req.list)); }
export async function createVenue(req, res) { res.status(201).json({ data: serialize(await venues.create(req.input)) }); }
export async function getVenue(req, res) { res.json({ data: serialize(await venues.get(req.params.id)) }); }
export async function updateVenue(req, res) { res.json({ data: serialize(await venues.update(req.params.id, req.input)) }); }
export async function deleteVenue(req, res) { await venues.archive(req.params.id); res.status(204).end(); }
export async function listSessions(req, res) { res.json(await sessions.list(req.user, req.list)); }
export async function createSession(req, res) { res.status(201).json({ data: sessions.response(await sessions.create(req.input, req.user)) }); }
export async function getSession(req, res) { res.json({ data: await sessions.detail(req.params.id, req.user) }); }
export async function updateSession(req, res) { res.json({ data: sessions.response(await sessions.update(req.params.id, req.input, req.user)) }); }
export async function deleteSession(req, res) { await sessions.remove(req.params.id); res.status(204).end(); }
export async function mark(req, res) {
  const record = await attendance.mark(req.params.id, req.user, req.input);
  res.status(201).json({ data: { id: String(record._id), sessionId: String(record.sessionId), status: 'PRESENT', distanceM: record.distanceM, markedAt: record.markedAt } });
}
export async function summary(req, res) { res.json({ data: await attendance.summary(req.params.id, req.user) }); }
export async function present(req, res) { res.json(await attendance.list(req.params.id, req.user, req.list, true)); }
export async function absent(req, res) { res.json(await attendance.list(req.params.id, req.user, req.list, false)); }
export async function sendReminders(req, res) {
  const { run, created } = await reminders.queue(req.params.id, req.user);
  res.status(created ? 202 : 200).json({ data: reminders.status(run, req.params.id) });
}
export async function getReminders(req, res) { res.json({ data: await reminders.read(req.params.id, req.user) }); }
