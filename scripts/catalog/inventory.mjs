import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export function summarizeCatalog(records) {
  if (!Array.isArray(records)) throw new TypeError('O catálogo deve ser uma lista.');
  const categories = new Map();
  const slugs = new Set();
  const duplicates = new Set();
  const invalid = [];
  for (const [index, entry] of records.entries()) {
    if (!entry || typeof entry.slug !== 'string' || !entry.slug.trim() ||
        !Array.isArray(entry.categories) || typeof entry.categories[0] !== 'string' ||
        !entry.categories[0].trim()) {
      invalid.push(index);
      continue;
    }
    if (slugs.has(entry.slug)) {
      duplicates.add(entry.slug);
      continue;
    }
    slugs.add(entry.slug);
    const primary = entry.categories[0];
    categories.set(primary, (categories.get(primary) ?? 0) + 1);
  }
  return {
    records: records.length,
    uniqueValidSlugs: slugs.size,
    primaryCategories: Object.fromEntries([...categories].sort(([a], [b]) => a.localeCompare(b))),
    duplicateSlugs: [...duplicates].sort(),
    invalidRowIndices: invalid,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const path = process.argv[2] ?? 'assets/catalog.json';
  try {
    const report = summarizeCatalog(JSON.parse(await readFile(path, 'utf8')));
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    if (report.duplicateSlugs.length || report.invalidRowIndices.length) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(String(error) + '\n');
    process.exitCode = 1;
  }
}
