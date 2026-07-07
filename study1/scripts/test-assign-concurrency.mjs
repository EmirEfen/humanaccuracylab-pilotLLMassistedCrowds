// Fires N concurrent requests at /assign and reports the resulting condition
// distribution. Per the spec's testing section: this is the one thing that
// fails silently if the pg_advisory_xact_lock isn't wired correctly, so this
// should be run against a deployed (or `netlify dev`) instance before real
// recruitment.
//
// Usage:
//   node scripts/test-assign-concurrency.mjs https://study1.humanaccuracylab.com 20
//   node scripts/test-assign-concurrency.mjs http://localhost:8888 20

const baseUrl = process.argv[2];
const n = Number(process.argv[3] || 20);

if (!baseUrl) {
  console.error('Usage: node scripts/test-assign-concurrency.mjs <base-url> [count]');
  process.exit(1);
}

const url = `${baseUrl.replace(/\/$/, '')}/.netlify/functions/assign`;

async function callAssign(i) {
  try {
    const res = await fetch(url);
    const body = await res.json();
    if (!res.ok) {
      return { ok: false, i, status: res.status, error: body?.error };
    }
    return { ok: true, i, condition: body.condition };
  } catch (err) {
    return { ok: false, i, error: err.message };
  }
}

const results = await Promise.all(Array.from({ length: n }, (_, i) => callAssign(i)));

const failures = results.filter((r) => !r.ok);
const successes = results.filter((r) => r.ok);

const counts = successes.reduce((acc, r) => {
  acc[r.condition] = (acc[r.condition] || 0) + 1;
  return acc;
}, {});

console.log(`\n${n} concurrent requests to ${url}`);
console.log(`Successes: ${successes.length}, Failures: ${failures.length}`);
console.log('Condition counts:', counts);

if (failures.length) {
  console.log('\nFailures:');
  for (const f of failures) console.log(`  #${f.i}: ${f.status ?? ''} ${f.error}`);
}

const values = Object.values(counts);
const balanced = values.length > 0 && Math.max(...values) - Math.min(...values) <= 1;
console.log(balanced ? '\n✅ Conditions look balanced.' : '\n⚠️  Conditions are NOT balanced — check the advisory lock.');
