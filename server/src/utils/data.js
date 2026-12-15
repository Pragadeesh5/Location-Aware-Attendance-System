export function serialize(document) {
  const value = document.toObject ? document.toObject() : { ...document };
  value.id = String(value._id);
  delete value._id;
  delete value.__v;
  return value;
}
export const pagination = (page, limit, total) => ({ page, limit, total, totalPages: Math.ceil(total / limit) });
export function literalSearch(query) {
  return new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}
