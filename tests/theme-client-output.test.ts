import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { checkClientCatalog } from '../scripts/ci/check-client-catalog';
import { invitationTemplates } from '../lib/invitation/templates';

test('the production check distinguishes a public catalog link from a private catalog row', () => {
  const { id, slug, name } = invitationTemplates[0];
  for (const label of [JSON.stringify({ slug, name }), `/templates/${slug}`, 'INV-JVFlower-01', 'id:42,slug:"other"']) {
    assert.doesNotThrow(() => checkClientCatalog(label));
  }
  for (const source of [`make({id:${id},slug:"${slug}",name:"sample"})`, JSON.stringify({ slug, id }),
    `record({ 'id': ${id}, 'slug': '${slug}' })`, '"WED-JV-F-BG-9001.webp"', '"WED-JV-P-MOT-9001"']) {
    assert.throws(() => checkClientCatalog(source), /private/);
  }
});

test('the build check pairs fields on the same object, independent of ordering and nesting', () => {
  const { id, slug } = invitationTemplates[0];
  const row = { id, sample: { id: 0, slug: 'unrelated' }, name: 'Example', slug };
  for (const source of [JSON.stringify(row), JSON.stringify(JSON.stringify([row])),
    JSON.stringify(JSON.stringify(row)).slice(1, -1), JSON.stringify({ slug, id: String(id) }),
    `fn({slug:'${slug}',style:pick({name:'other'}),id:${id}})`, `fn({id:${id},meta:{slug:'other'},slug:\`${slug}\`})`,
    `fn({"slug":"${slug}",name:"test",["id"]:${id}})`, `const asset="/preview/WED-JV-F-OBJ-9001_small.webp"`]) {
    assert.throws(() => checkClientCatalog(source), /private/);
  }
  for (const source of [JSON.stringify([{ id }, { slug }]), JSON.stringify({ id, nested: { slug } }),
    JSON.stringify({ slug, nested: { id } }), `fn({id:${id},slug:'not-real'}, {name:'Example',slug:'${slug}'})`]) {
    assert.doesNotThrow(() => checkClientCatalog(source));
  }
});

test('literal browser records keep their meaning through parentheses and string escapes', () => {
  const { id, slug } = invitationTemplates[0];
  const escaped = `{"\\u0069d":${id},"s\\u006cug":"${slug}"}`;
  for (const source of [`emit({id:(${id}),slug:('${slug}')})`, `send(${escaped})`,
    `JSON.parse(${JSON.stringify(`[${escaped}]`)})`, `let item={[("id")]:${id},[("slug")]:"${slug}"}`,
    'let file="WED\\x2dJV-F-BG-9001.webp"', 'const key=`WED-JV-P-\\u004dOT-9001`']) {
    assert.throws(() => checkClientCatalog(source), /private/);
  }
  for (const source of [`send({"\\u0069d":${id},nested:{"s\\u006cug":"${slug}"}})`,
    'const code="INV\\x2dJVFlower-01"', 'const label="WED\\x2dJV-P-MOT-0000"']) {
    assert.doesNotThrow(() => checkClientCatalog(source));
  }
});

test('a literal can contain a character escape or line continuation without a hex escape', () => {
  const { id, slug } = invitationTemplates[0];
  const split = '\\' + '\n';
  for (const source of [
    `emit({"i\\d":(${id}),"s\\lug":"${slug}"})`,
    `emit({"i${split}d":${id},"s${split}lug":"${slug}"})`,
    'const file="WED\\-JV-F-BG-9001.webp"',
    `const file="WED-${split}JV-F-BG-9001.webp"`,
  ]) assert.throws(() => checkClientCatalog(source), /private/, source);
  for (const source of [
    `emit({"i\\d":${id}},{"s\\lug":"${slug}"})`,
    `emit({"i${split}d":${id},child:{"s${split}lug":"${slug}"}})`,
    `const code="INV-${split}JVFlower-01"`,
  ]) assert.doesNotThrow(() => checkClientCatalog(source));
});

test('the client scene palette has no catalog runtime import and production checks emitted scripts', () => {
  const dna = readFileSync('lib/catalog/dna.ts', 'utf8');
  assert.doesNotMatch(dna, /^(?:import|export) (?!type )[^;]*?from ['"][^'"]*(?:templates|worlds|discovery|occasion-index)['"]/m);
  const job = readFileSync('scripts/ci/app.sh', 'utf8');
  assert.match(job, /pnpm build[\s\S]*pnpm exec tsx scripts\/ci\/check-client-catalog\.ts/);
});
