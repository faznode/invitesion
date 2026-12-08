// Step B.5, its second half (LK-06): every presentation of the catalog gives each design it lists one server-rendered
// link to that design's template page, so a crawler, a new tab and a browser without JavaScript all reach the page.
// The card is that link; a plain click or a key press still opens the quick look, as the button it replaced did.
import assert from 'node:assert/strict';
import Module from 'node:module';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { toCatalogItems } from '../lib/catalog/catalog-items';
import { discoverableTemplates } from '../lib/catalog/discovery';

// A CSS module is a build-time import. Under the test runner it answers each class name with the name itself.
const classNames = new Proxy({}, { get: (_target, key) => (typeof key === 'string' && key !== '__esModule' ? key : undefined) });
(Module as unknown as { _extensions: Record<string, (module: { exports: unknown }) => void> })._extensions['.css'] = (module) => {
  module.exports = classNames;
};
// Loaded after the line above, which a hoisted `import` would run before.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { WorldCatalog, isPlainClick } = require('../components/worlds/shared/world-catalog') as typeof import('../components/worlds/shared/world-catalog');

const LAYOUTS = ['suite', 'party', 'album', 'ledger', 'posters', 'replies', 'shelf'] as const;
const items = toCatalogItems(discoverableTemplates, 'en', 'IDR');
const render = (layout: (typeof LAYOUTS)[number]) => renderToStaticMarkup(createElement(WorldCatalog, { title: 'Designs', lead: 'Every design.', items, layout }));
const anchors = (html: string) => [...html.matchAll(/<a\b[^>]*>/g)].map((match) => match[0]);
const templateLinks = (html: string) => anchors(html).filter((tag) => /\bhref="\/templates\/[a-z0-9-]+"/.test(tag));
const hrefOf = (tag: string) => /\bhref="([^"]+)"/.exec(tag)![1];

test('B.5: the catalog under test lists every discoverable design', () => {
  assert.ok(items.length > 0);
  assert.equal(new Set(items.map((item) => item.slug)).size, items.length, 'no design twice');
});

for (const layout of LAYOUTS) {
  test(`B.5: the "${layout}" catalog renders one link per design to its template page, on the server`, () => {
    const links = templateLinks(render(layout));
    const linked = links.map(hrefOf).sort();
    assert.deepEqual(linked, items.map((item) => `/templates/${item.slug}`).sort(), 'one link per listed design, and no other template page');
  });
}

for (const layout of LAYOUTS.filter((name) => name !== 'ledger')) {
  test(`B.5: in the "${layout}" catalog the link is the quick-look control, and it says that it opens a dialog`, () => {
    const html = render(layout);
    for (const tag of templateLinks(html)) assert.match(tag, /\baria-haspopup="dialog"/, tag);
    assert.doesNotMatch(html, /<button\b[^>]*aria-label="Quick look: /, 'no card is a button beside its link');
    assert.equal((html.match(/Quick look/g) ?? []).length, items.length, 'each design names its quick look once');
  });
}

test('B.5: the "ledger" catalog keeps its quick-look button beside the link it already had', () => {
  const html = render('ledger');
  assert.equal((html.match(/<button\b[^>]*>(?:(?!<\/button>).)*Quick look/g) ?? []).length, items.length);
  for (const tag of templateLinks(html)) assert.doesNotMatch(tag, /aria-haspopup/, 'its link goes to the page and opens nothing');
});

test('B.5: only a plain primary click opens the quick look; a click meant for a new tab or window follows the link', () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false };
  assert.equal(isPlainClick(click), true);
  assert.equal(isPlainClick({ ...click, button: 1 }), false, 'middle click: new tab');
  assert.equal(isPlainClick({ ...click, metaKey: true }), false, 'Command-click: new tab');
  assert.equal(isPlainClick({ ...click, ctrlKey: true }), false, 'Control-click: new tab');
  assert.equal(isPlainClick({ ...click, shiftKey: true }), false, 'Shift-click: new window');
  assert.equal(isPlainClick({ ...click, altKey: true }), false, 'Alt-click: download');
});
