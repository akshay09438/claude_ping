const fs = require('fs');
const path = require('path');

const { getForegroundWindowTitle } = require('./window-monitor');
const { createStateDetector } = require('./state-detector');
const { createSoundPlayer } = require('./sound-player');

// Load config
const configPath = path.join(__dirname, 'config.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const detector = createStateDetector(config.patterns);
const soundPlayer = createSoundPlayer(path.resolve(__dirname, config.soundFile));

let wasWaiting = false;
let isRunning = true;

console.log('🎧 Claude Watcher running...');
console.log(`   Patterns: ${config.patterns.join(', ')}`);
console.log(`   Sound: ${config.soundFile}`);
console.log('   Press Ctrl+C to stop.\n');

async function tick() {
    if (!isRunning) return;

    try {
        const title = await getForegroundWindowTitle();
        const isWaiting = detector.isWaiting(title);

        if (isWaiting && !wasWaiting) {
            console.log(`\n🔔 Claude waiting: "${title}"`);
            soundPlayer.play();
        }

        wasWaiting = isWaiting;
    } catch (err) {
        console.warn('Warning:', err.message);
    }

    if (isRunning) {
        setTimeout(tick, config.pollIntervalMs);
    }
}

process.on('SIGINT', () => {
    console.log('\n\n👋 Claude Watcher stopped.');
    isRunning = false;
    process.exit(0);
});

tick();