import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeCatalog } from './inventory.mjs';

test('conta apenas a categoria primária de cada slug válido', () => {
  const report = summarizeCatalog([
    { slug: 'a', categories: ['3d', 'maps'] },
    { slug: 'b', categories: ['maps'] },
    { slug: 'a', categories: ['maps'] },
    null,
    { slug: 'c', categories: [] },
  ]);
  assert.deepEqual(report.primaryCategories, { '3d': 1, maps: 1 });
  assert.deepEqual(report.duplicateSlugs, ['a']);
  assert.deepEqual(report.invalidRowIndices, [3, 4]);
  assert.equal(report.uniqueValidSlugs, 2);
  assert.equal(report.records, 5);
});

test('rejeita entradas que não sejam listas', () => {
  assert.throws(() => summarizeCatalog({}), TypeError);
  assert.deepEqual(summarizeCatalog([]).primaryCategories, {});
});
