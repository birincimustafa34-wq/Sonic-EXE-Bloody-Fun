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
  'function downsampleGhostSamples', 'function probeLocalStorage', 'STORAGE_DIAGNOSTICS',
  'fixedStepPlan', 'function buildDiagnosticReport', 'MAX_PARTICLES',
  'ENEMY_TELEGRAPH_PROFILES', 'function initialEnemyAttackClock',
  'function enemyTelegraphHoldX', 'function enemyTelegraphProfileChecks',
  'function normalizeGhostSamples', 'function ghostSampleYAtTime', 'function ghostReplayChecks',
  'RUNNER_GAIT', 'RUNNER_SPRITE_CACHE', "id:'nullReaper'", "null-reaper-showcase"
]) {
  assert.ok(source.includes(required), 'Missing expected engine feature: ' + required);
}

const downsampleMatch = source.match(/function downsampleGhostSamples\(samples,limit=900\)\{[\s\S]*?\n  \}/);
assert.ok(downsampleMatch, 'Could not isolate the ghost history downsampler');
const downsampleGhostSamples = new Function('return (' + downsampleMatch[0] + ');')();
const sourceSamples = Array.from({ length: 1500 }, (_, index) => [index, 1500 - index]);
const compacted = downsampleGhostSamples(sourceSamples, 900);
assert.equal(compacted.length, 900);
assert.deepEqual(compacted[0], sourceSamples[0]);
assert.deepEqual(compacted.at(-1), sourceSamples.at(-1));
assert.ok(compacted.every((sample, index) => index === 0 || compacted[index - 1][0] < sample[0]));
assert.deepEqual(downsampleGhostSamples([[1, 2], [3, 4]], 900), [[1, 2], [3, 4]]);
assert.deepEqual(downsampleGhostSamples(null, 900), []);
assert.deepEqual(downsampleGhostSamples(sourceSamples, 1), [sourceSamples.at(-1)]);

const normalizerMatch = source.match(/function normalizeGhostSamples\(samples,limit=1500\)\{[\s\S]*?\n  \}/);
const sampleAtTimeMatch = source.match(/function ghostSampleYAtTime\(samples,time,fallbackY\)\{[\s\S]*?\n  \}/);
const replayChecksMatch = source.match(/function ghostReplayChecks\(\)\{[\s\S]*?\n  \}/);
assert.ok(normalizerMatch && sampleAtTimeMatch && replayChecksMatch, 'Could not isolate ghost replay helpers');
const normalizeGhostSamples = new Function('return (' + normalizerMatch[0] + ');')();
const ghostSampleYAtTime = new Function('return (' + sampleAtTimeMatch[0] + ');')();
const ghostReplayChecks = new Function('normalizeGhostSamples','ghostSampleYAtTime','return (' + replayChecksMatch[0] + ');')(normalizeGhostSamples,ghostSampleYAtTime);
const normalizedGhost = normalizeGhostSamples([[.24,48],[.12,12],[.12,18],[-.12,9],[.36,NaN],['.48',55],[.6,60,99]],1500);
assert.deepEqual(normalizedGhost, [[.12,18],[.24,48],[.6,60]]);
assert.deepEqual(normalizeGhostSamples([[0,10],[1,20],[2,30]],2), [[1,20],[2,30]]);
assert.deepEqual(normalizeGhostSamples(null,1500), []);
assert.deepEqual(normalizeGhostSamples([[0,0]],0), []);
assert.equal(ghostSampleYAtTime([[0,100],[.1,200],[.3,300]],.2,-1),250);
assert.equal(ghostSampleYAtTime([[0,100],[.1,200],[.3,300]],.1,-1),200);
assert.equal(ghostSampleYAtTime([[0,100],[.1,200],[.3,300]],-.1,777),777);
assert.equal(ghostSampleYAtTime([[0,100],[.1,200],[.3,300]],.4,777),777);
assert.equal(ghostSampleYAtTime([],0,777),777);
assert.equal(ghostReplayChecks(),true);

const runnerMatch = source.match(/function buildRunnerSprite\(frame,sliding\)\{[\s\S]*?\n  \}/);
assert.ok(runnerMatch, 'Could not isolate buildRunnerSprite');
const runnerCtxStub={clearCalls:0,fillStyle:'',clearRect(){this.clearCalls++;},fillRect(){}};
const runnerCacheStub={frame:-1,sliding:null,rebuilds:0,hits:0};
const runnerGaitStub=[
  {aX:10,aY:21,bX:20,bY:21,aS:6,bS:18},
  {aX:8,aY:19,bX:21,bY:22,aS:4,bS:20},
  {aX:12,aY:22,bX:17,bY:19,aS:8,bS:16},
  {aX:18,aY:21,bX:8,bY:20,aS:20,bS:4}
];
const buildRunnerSprite = new Function('runnerCtx','runnerPixel','RUNNER_SPRITE_CACHE','RUNNER_GAIT',
  'return (' + runnerMatch[0] + ');')(runnerCtxStub,()=>{},runnerCacheStub,runnerGaitStub);
assert.equal(buildRunnerSprite(0,false),true);
assert.equal(buildRunnerSprite(0,false),false);
assert.equal(buildRunnerSprite(1,false),true);
assert.equal(buildRunnerSprite(0,true),true);
assert.equal(buildRunnerSprite(2,true),false);
assert.equal(runnerCtxStub.clearCalls,3);
assert.equal(runnerCacheStub.rebuilds,3);
assert.equal(runnerCacheStub.hits,2);

const profiles = {
  lancer: { warning: .82, lunge: .44, holdGap: 86, triggerGap: 220 },
  storm: { warning: .78, lunge: .56, holdGap: 86, triggerGap: 220 },
  weaver: { warning: 1.05, lunge: .72, holdGap: 92, triggerGap: 240 },
  reaper: { warning: .92, lunge: .64, holdGap: 94, triggerGap: 230 }
};
const profileMatch = source.match(/function enemyTelegraphProfileChecks\(profiles\)\{[\s\S]*?\n  \}/);
const clockMatch = source.match(/function initialEnemyAttackClock\(kind,randomDelay,spawnX,holdX,travelRate,profiles\)\{[\s\S]*?\n  \}/);
const holdMatch = source.match(/function enemyTelegraphHoldX\(playerX,playerWidth,profile\)\{[\s\S]*?\n  \}/);
assert.ok(profileMatch && clockMatch && holdMatch);
const profileChecks = new Function('return (' + profileMatch[0] + ');')();
const initialEnemyAttackClock = new Function('return (' + clockMatch[0] + ');')();
const enemyTelegraphHoldX = new Function('return (' + holdMatch[0] + ');')();
assert.equal(profileChecks(profiles), true);
assert.equal(enemyTelegraphHoldX(132, 46, profiles.lancer), 264);

for (const [kind, profile] of Object.entries(profiles)) {
  for (const [baseSpeed, pressure] of [[360, 1], [650, 1.06], [850, 1.12]]) {
    const travelRate = baseSpeed * pressure * 1.16;
    const holdX = enemyTelegraphHoldX(132, 46, profile);
    const clock = initialEnemyAttackClock(kind, 3, 1030, holdX, travelRate, profiles);
    const approachDistance = Math.max(0, 1030 - holdX - profile.triggerGap);
    assert.ok(Math.abs(clock * travelRate - approachDistance) < 1e-7);
    assert.ok(profile.warning > profile.triggerGap / travelRate);
    assert.ok(Number.isFinite(clock) && clock >= 0);
  }
}
assert.equal(initialEnemyAttackClock('hover', 3, 1030, 264, 500, profiles), 3);

const sandboxIds = [...html.matchAll(/data-sandbox="([^"]+)"/g)].map(match => match[1]);
assert.ok(sandboxIds.includes('null-reaper-showcase'));
assert.equal(new Set(sandboxIds).size, sandboxIds.length);

console.log('PASS: inline game JavaScript parses');
console.log('PASS: config.js parses');
console.log('PASS: save / fixed-step diagnostics remain present');
console.log('PASS: ghost replay compaction preserves capacity, order and endpoints');
console.log('PASS: elite telegraphs use speed-aware first-attack approach timing');
console.log('PASS: warning durations cover final approach at three speed tiers');
console.log('PASS: ordinary enemy first-attack timing remains randomized');
console.log('PASS: ghost replay normalization, ordering, deduplication and interpolation');
console.log('PASS: runner sprite cache skips redundant redraws and reuses slide poses');
console.log('PASS: Null Reaper catalogue and unique Test Lab sandbox are registered');
