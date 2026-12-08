import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// 1. Static & Security Checks
const swSrc = read('sw.js');
const appSrc = read('app.js');
const v9Src = read('v9-engines.js');
const htmlSrc = read('index.html');
const gsSrc = read('Code.gs');

assert.match(htmlSrc, /Content-Security-Policy/i, 'index.html must include a CSP meta tag');
assert.match(v9Src, /^['"]use strict['"];/m, 'v9-engines.js must enable strict mode');
assert.doesNotMatch(appSrc, /commons\.wikimedia\.org/, 'app.js must not contain runtime Wikimedia URLs');
assert.doesNotMatch(swSrc, /wikimedia\.org/, 'sw.js must not reference Wikimedia');
assert.doesNotMatch(appSrc, /PIN 1234/, 'app.js must not leak default PIN in comments');
assert.match(swSrc, /aiia-force-v9-0-2-packs/, 'sw.js must whitelist PACKS_CACHE');
assert.match(swSrc, /req\.method !== 'GET'/, 'sw.js must bypass non-GET requests');
assert.match(swSrc, /req\.mode === 'navigate'/, 'sw.js must restrict index.html fallback to navigation');
assert.match(gsSrc, /sanitizeCell_/, 'Code.gs must sanitize formula injection');
assert.match(gsSrc, /payload\.action === 'pull'/, 'Code.gs must support POST pull');

// 2. Behavioral Sandbox Simulation of app.js + v9-engines.js
const storage = new Map();
const sandbox = {
  console,
  Math, Date, JSON, Array, Object, Set, Map, String, Number, Boolean, RegExp, Error, Promise, URL, URLSearchParams,
  setTimeout: () => 1,
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {},
  localStorage: {
    getItem: k => (storage.has(k) ? storage.get(k) : null),
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  },
  navigator: { userAgent: 'NodeQA', platform: 'Linux', onLine: false },
  document: {
    hidden: false,
    getElementById: () => null,
    querySelectorAll: () => [],
    addEventListener: () => {},
    createElement: () => ({ style: {}, getContext: () => ({}), click: () => {} })
  },
  addEventListener: () => {},
  removeEventListener: () => {},
  fetch: async () => ({ ok: false, status: 503, json: async () => ({}) })
};
sandbox.window = sandbox;
vm.createContext(sandbox);

vm.runInContext(read('data-english.js'), sandbox);
vm.runInContext(read('data-stem.js'), sandbox);
vm.runInContext(read('data-content.js'), sandbox);
vm.runInContext(appSrc, sandbox);
vm.runInContext(v9Src, sandbox);

const run = code => vm.runInContext(code, sandbox);

// Test A: Custom Question object -> getAllQuestions() & pickZeroRepeatQuestions() must NOT crash
run(`
  state.customQs.push({
    id: 'cq_test_1',
    grade: 7,
    topic: 'G7 Science',
    q: 'What is H2O?',
    o: ['Oxygen', 'Hydrogen', 'Water', 'Helium'],
    a: 2,
    si: 'ජලය'
  });
`);
const picked = run(`pickZeroRepeatQuestions(5, 'G7 Science', 7, 0)`);
assert.ok(Array.isArray(picked) && picked.length > 0, 'pickZeroRepeatQuestions must succeed with customQs');
const cqTuple = run(`getAllQuestions().find(q => q[0] === 'cq_test_1')`);
assert.ok(cqTuple, 'customQ must be adapted into tuple format');
assert.equal(cqTuple[4][0], 'Water', 'correct option must be rotated to index 0');

// Test B: saveVocabWord object -> getStudentVocabList() must NOT crash
run(`activeUserIdx = 0; saveVocabWord('ecosystem', 'living community', 'පරිසර පද්ධතිය');`);
const hasEco = run(`getStudentVocabList(state.students[0]).some(v => v.word === 'ecosystem')`);
assert.equal(hasEco, true, 'Word Vault must read saved word objects without crashing');

// Test C: ID-based student cloud merge (reversed array order must NOT cross-corrupt students)
run(`
  mergeCloudStudents([
    { id: 'I2', name: 'I2', grade: 5, xp: 999, updatedAt: Date.now() + 5000, savedWords: [{ w: 'sun', en: 'star', si: '' }], flaggedUnits: { u5: true } },
    { id: 'A1', name: 'A1', grade: 7, xp: 50, updatedAt: Date.now() + 5000, savedWords: [{ w: 'ecosystem', en: 'living community', si: 'පරිසර පද්ධතිය' }], flaggedUnits: { u7: true } }
  ]);
`);
const stA1 = run(`state.students.find(s => s.id === 'A1')`);
const stI2 = run(`state.students.find(s => s.id === 'I2')`);
assert.equal(stA1.grade, 7, 'A1 must remain Grade 7 after out-of-order cloud merge');
assert.equal(stA1.xp, 50, 'A1 must receive A1 XP, not I2 XP');
assert.equal(stI2.xp, 999, 'I2 must receive I2 XP');
assert.equal(stA1.savedWords.filter(x => x.w === 'ecosystem').length, 1, 'savedWords must deduplicate by word key');
assert.equal(stA1.flaggedUnits.u7, true, 'flaggedUnits must merge from cloud');

// Test D: verifyPin rejects plaintext fallback
assert.equal(run(`verifyPin('1234', '1234')`), false, 'verifyPin must reject plaintext PIN targets');
assert.equal(run(`verifyPin('1234', hashPin('1234'))`), true, 'verifyPin must accept valid SHA-256 hash');

// Test E: resetV9SessionState & resetSessionUIState run cleanly
run(`resetSessionUIState();`);

console.log('ALL AIIA FORCE v9.0.2 BEHAVIORAL & SECURITY REGRESSION TESTS PASSED!');
