import test from 'node:test';
import assert from 'node:assert/strict';
import { literalSearch, pagination, serialize } from '../src/utils/data.js';
test('search treats regular expression operators as literal characters', () => {
  for (const value of ['a+b', '[test]', '(name)', 'a.b', '$name', 'x*y', 'a?b', 'a|b', 'a\\b']) {
    assert.ok(literalSearch(value).test(value));
  }
  assert.equal(literalSearch('.*').test('arbitrary text'), false);
});
test('pagination handles empty results', () => assert.deepEqual(pagination(1, 20, 0), { page: 1, limit: 20, total: 0, totalPages: 0 }));
test('serialization removes internal version keys', () => assert.deepEqual(serialize({ _id: 123, __v: 2, name: 'PTC' }), { id: '123', name: 'PTC' }));
