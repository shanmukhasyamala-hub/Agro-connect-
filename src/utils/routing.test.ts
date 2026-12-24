import test from 'node:test';
import assert from 'node:assert/strict';
import { getPathForView, normalizePathname, parseRoutePathname } from './routing';

test('parseRoutePathname maps all core Agro Connect paths cleanly', () => {
  assert.deepEqual(parseRoutePathname('/'), { view: 'home', matched: true });
  assert.deepEqual(parseRoutePathname('/seeds'), { view: 'seeds', matched: true });
  assert.deepEqual(parseRoutePathname('/seeds/'), { view: 'seeds', matched: true });
  assert.deepEqual(parseRoutePathname('/FERTILIZERS'), { view: 'fertilizers', matched: true });
  assert.deepEqual(parseRoutePathname('/crop-protection'), { view: 'crop-protection', matched: true });
  assert.deepEqual(parseRoutePathname('/organic'), { view: 'organic', matched: true });
  assert.deepEqual(parseRoutePathname('/equipment'), { view: 'equipment', matched: true });
  assert.deepEqual(parseRoutePathname('/services'), { view: 'services', matched: true });
  assert.deepEqual(parseRoutePathname('/wholesale'), { view: 'wholesale', matched: true });
  assert.deepEqual(parseRoutePathname('/become-dealer'), { view: 'become-dealer', matched: true });
  assert.deepEqual(parseRoutePathname('/about'), { view: 'about', matched: true });
  assert.deepEqual(parseRoutePathname('/contact'), { view: 'contact', matched: true });
  assert.deepEqual(parseRoutePathname('/admin'), { view: 'admin', matched: true });
});

test('parseRoutePathname falls back to home on unmatched catch-all paths', () => {
  assert.deepEqual(parseRoutePathname('/unknown-route'), { view: 'home', matched: false });
  assert.deepEqual(parseRoutePathname('/seeds/non-existent/page'), { view: 'home', matched: false });
  assert.equal(normalizePathname('/seeds?crop=paddy#top'), '/seeds');
});

test('getPathForView returns canonical clean paths', () => {
  assert.equal(getPathForView('home'), '/');
  assert.equal(getPathForView('seeds'), '/seeds');
  assert.equal(getPathForView('equipment'), '/equipment');
});
