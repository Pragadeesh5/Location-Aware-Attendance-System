import { Venue } from '../models/index.js';
import { ApiError } from '../utils/errors.js';
import { serialize, literalSearch, pagination } from '../utils/data.js';
export async function list(query) {
  const { page, limit, q } = query;
  const filter = { archivedAt: null };
  if (q) filter.name = literalSearch(q);
  const [items, total] = await Promise.all([
    Venue.find(filter).sort({ name: 1, _id: 1 }).skip((page - 1) * limit).limit(limit),
    Venue.countDocuments(filter)
  ]);
  return { data: items.map(serialize), meta: pagination(page, limit, total) };
}
export async function get(id) {
  const venue = await Venue.findById(id);
  if (!venue) throw new ApiError(404, 'VENUE_NOT_FOUND', 'Venue was not found.');
  return venue;
}
export const create = input => Venue.create(input);
export async function update(id, input) {
  const venue = await Venue.findOneAndUpdate({ _id: id, archivedAt: null }, { $set: input }, { new: true });
  if (!venue) throw new ApiError(404, 'VENUE_NOT_FOUND', 'Active venue was not found.');
  return venue;
}
export async function archive(id) {
  const venue = await Venue.findByIdAndUpdate(id, { $set: { archivedAt: new Date() } });
  if (!venue) throw new ApiError(404, 'VENUE_NOT_FOUND', 'Venue was not found.');
}
export async function snapshot(id) {
  const venue = await get(id);
  if (venue.archivedAt) throw new ApiError(409, 'VENUE_ARCHIVED', 'Choose an active venue.');
  return { name: venue.name, latitude: venue.latitude, longitude: venue.longitude, radiusM: venue.radiusM };
}
