const test = require('node:test');
const assert = require('node:assert/strict');
const { activitySeries, sumRecentActivity } = require('../src/lib/analytics');

test('activity series creates a stable number of calendar days and fills inactive dates with zero', () => {
  const rows = activitySeries(
    [{ _id: '2026-11-18', count: 2 }, { _id: '2026-11-20', count: 1 }],
    [{ _id: '2026-11-19', count: 1 }],
    4,
  );
  assert.deepEqual(rows, [
    { date: '2026-11-17', patients: 0, doctors: 0 },
    { date: '2026-11-18', patients: 2, doctors: 0 },
    { date: '2026-11-19', patients: 0, doctors: 1 },
    { date: '2026-11-20', patients: 1, doctors: 0 },
  ]);
});

test('activity series returns no rows when both timelines are empty', () => {
  assert.deepEqual(activitySeries([], [], 14), []);
});

test('recent activity totals use only the requested trailing number of days', () => {
  assert.equal(sumRecentActivity([{ count: 2 }, { count: 1 }, { count: 4 }], 2), 5);
});
