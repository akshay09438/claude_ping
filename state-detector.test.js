const { createStateDetector } = require('./state-detector');

const detector = createStateDetector([
    "Continue?",
    "Awaiting Input",
    "⚠"
]);

const tests = [
    { title: "Claude Code — Continue?", expected: true },
    { title: "Awaiting Input - Claude", expected: true },
    { title: "⚠ Claude needs your input", expected: true },
    { title: "Claude Code — Working...", expected: false },
    { title: "npm install running", expected: false },
    { title: "", expected: false },
    { title: null, expected: false }
];

let passed = 0;
tests.forEach(({ title, expected }) => {
    const result = detector.isWaiting(title);
    const ok = result === expected;
    console.log(`${ok ? '✓' : '✗'} "${title}" -> ${result} (expected ${expected})`);
    if (ok) passed++;
});

console.log(`\n${passed}/${tests.length} tests passed`);
process.exit(passed === tests.length ? 0 : 1);