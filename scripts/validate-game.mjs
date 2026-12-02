import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const config = readFileSync('config.js', 'utf8');
const scriptTags = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
const inlineScripts = scriptTags.filter(([, attributes, body]) => !/\bsrc\s*=/.test(attributes) && body.trim());

assert.ok(inlineScripts.length > 0, 'Expected at least one inline game script');
for (const [, , body] of inlineScripts) new Function(body);
new Function(config);

const source = inlineScripts.map(([, , body]) => body).join('\n');
for (const required of [
  'function downsampleGhostSamples',
  'function probeLocalStorage',
  'STORAGE_DIAGNOSTICS',
  'fixedStepPlan',
  'function buildDiagnosticReport',
  'MAX_PARTICLES'
]) {
  assert.ok(source.includes(required), 'Missing expected engine feature: ' + required);
}

const helperMatch = source.match(/function downsampleGhostSamples\(samples,limit=900\)\{[\s\S]*?\n  \}/);
assert.ok(helperMatch, 'Could not isolate the ghost history downsampler');
const downsampleGhostSamples = new Function('return (' + helperMatch[0] + ');')();

const sourceSamples = Array.from({ length: 1500 }, (_, index) => [index, 1500 - index]);
const compacted = downsampleGhostSamples(sourceSamples, 900);
assert.equal(compacted.length, 900, 'Compacted replay should fit the degraded-save budget');
assert.deepEqual(compacted[0], sourceSamples[0], 'Compaction must keep the first replay sample');
assert.deepEqual(compacted.at(-1), sourceSamples.at(-1), 'Compaction must keep the last replay sample');
assert.ok(compacted.every((sample, index) => index === 0 || compacted[index - 1][0] < sample[0]),
  'Compacted replay samples must remain chronological and distinct');
assert.deepEqual(downsampleGhostSamples([[1, 2], [3, 4]], 900), [[1, 2], [3, 4]],
  'Small replay histories should remain unchanged');
assert.deepEqual(downsampleGhostSamples(null, 900), [],
  'Invalid replay data should safely produce an empty array');
assert.deepEqual(downsampleGhostSamples(sourceSamples, 1), [sourceSamples.at(-1)],
  'A one-sample replay budget should retain the most recent endpoint');

console.log('PASS: inline game JavaScript parses');
console.log('PASS: config.js parses');
console.log('PASS: persistence and runtime diagnostics are present');
console.log('PASS: ghost replay compaction preserves capacity, chronology and endpoints');
