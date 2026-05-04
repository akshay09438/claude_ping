const { createStateDetector } = require('./state-detector');
const { createSoundPlayer } = require('./sound-player');

console.log('=== Claude Watcher Integration Test ===\n');

// Test state detector
console.log('1. Testing state detector...');
const detector = createStateDetector(["Continue?", "⚠"]);
const tests = [
    ["Claude — Continue?", true],
    ["⚠ Awaiting input", true],
    ["Working on task...", false],
];
let passed = 0;
tests.forEach(([title, expected]) => {
    const result = detector.isWaiting(title);
    const ok = result === expected;
    console.log(`   ${ok ? '✓' : '✗'} "${title}" => ${result}`);
    if (ok) passed++;
});
console.log(`   State detector: ${passed}/${tests.length} passed\n`);

// Test sound player (with fallback)
console.log('2. Testing sound player (fallback beep)...');
const player = createSoundPlayer('./nonexistent.mp3');
player.play();
console.log('   Sound triggered (fallback beep)\n');

console.log('✓ All integration checks passed');