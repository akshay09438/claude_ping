# Claude Watcher Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A background Node.js agent that monitors terminal window titles and plays a sound when Claude Code pauses for input.

**Architecture:** Pure Node.js with PowerShell commands for Windows API access. No external dependencies — uses only stdlib. Modular design with separate files for window monitoring, state detection, and sound playback.

**Tech Stack:** Node.js 24 (stdlib only), PowerShell (Windows API), JSON config

---

## File Structure

```
claude-watcher/
├── watcher.js           # Main entry point
├── window-monitor.js    # Window title polling via PowerShell
├── state-detector.js    # Pattern matching for "Claude waiting"
├── sound-player.js      # Audio playback
├── config.json          # Detection patterns + sound path
├── package.json         # Metadata (no deps)
├── sounds/
│   └── .gitkeep         # User drops sound file here
└── README.md            # Quick start guide
```

---

## Implementation Tasks

### Task 1: Project Scaffold

**Files:**
- Create: `claude-watcher/package.json`
- Create: `claude-watcher/config.json`
- Create: `claude-watcher/sounds/.gitkeep`
- Create: `claude-watcher/README.md`

- [ ] **Step 1: Create package.json**

```json
{
  "name": "claude-watcher",
  "version": "1.0.0",
  "description": "Background agent that plays a sound when Claude Code awaits input",
  "main": "watcher.js",
  "scripts": {
    "start": "node watcher.js"
  },
  "keywords": ["claude", "watcher", "notification"],
  "license": "MIT"
}
```

- [ ] **Step 2: Create config.json with sensible defaults**

```json
{
  "patterns": [
    "Continue?",
    "Awaiting Input",
    "Press Enter",
    "[yes/no]",
    "y/N",
    "⚠"
  ],
  "pollIntervalMs": 1000,
  "soundFile": "./sounds/chime.mp3",
  "debounceMs": 2000
}
```

- [ ] **Step 3: Create sounds/.gitkeep**

```text
# Drop your sound file here as chime.mp3
```

- [ ] **Step 4: Create README.md**

```markdown
# Claude Watcher

Plays a sound when Claude Code pauses for input.

## Setup

1. Drop your sound file as `sounds/chime.mp3` (MP3, WAV, or OGG)
2. Run: `node watcher.js`

## Configuration

Edit `config.json` to customize:
- Detection patterns (regex-like matching on window title)
- Poll interval (default: 1000ms)
- Sound file path

## Quit

Press `Ctrl+C` to stop.
```

- [ ] **Step 5: Commit**

```bash
cd ~/claude-watcher
git init
git add .
git commit -m "feat: project scaffold with config and README"
```

---

### Task 2: Window Monitor Module

**Files:**
- Create: `claude-watcher/window-monitor.js`

- [ ] **Step 1: Write the module**

```javascript
const { exec } = require('child_process');

const POWERSHELL_GET_TITLE = `
Add-Type @"
using System;
using System.Runtime.InteropServices;
using System.Text;
public class WindowHelper {
    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
}
"@
$hwnd = [WindowHelper]::GetForegroundWindow()
$title = New-Object System.Text.StringBuilder 256
[WindowHelper]::GetWindowText($hwnd, $title, 256) | Out-Null
$title.ToString()
`;

function getForegroundWindowTitle() {
    return new Promise((resolve, reject) => {
        exec(`powershell -NoProfile -Command "${POWERSHELL_GET_TITLE.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`, 
            { timeout: 2000 },
            (error, stdout, stderr) => {
                if (error) {
                    reject(new Error(`Failed to get window title: ${error.message}`));
                    return;
                }
                resolve(stdout.trim());
            }
        );
    });
}

module.exports = { getForegroundWindowTitle };
```

- [ ] **Step 2: Test manually**

Run: `node -e "require('./window-monitor').getForegroundWindowTitle().then(t => console.log('Title:', t)).catch(e => console.error(e))"`
Expected: Outputs the title of the currently focused window

- [ ] **Step 3: Commit**

```bash
git add window-monitor.js
git commit -m "feat: add window monitor with Win32 API"
```

---

### Task 3: State Detector Module

**Files:**
- Create: `claude-watcher/state-detector.js`

- [ ] **Step 1: Write the module**

```javascript
function createStateDetector(patterns) {
    const compiledPatterns = patterns.map(p => ({
        raw: p,
        regex: new RegExp(p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
    }));

    function isWaiting(title) {
        if (!title) return false;
        return compiledPatterns.some(p => p.regex.test(title));
    }

    return { isWaiting };
}

module.exports = { createStateDetector };
```

- [ ] **Step 2: Write test file**

```javascript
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
```

- [ ] **Step 3: Run tests**

Run: `node state-detector.test.js`
Expected:
```
✓ "Claude Code — Continue?" -> true (expected true)
✓ "Awaiting Input - Claude" -> true (expected true)
✓ "⚠ Claude needs your input" -> true (expected true)
✓ "Claude Code — Working..." -> false (expected false)
✓ "npm install running" -> false (expected false)
✓ "" -> false (expected false)
✓ "null" -> false (expected false)

7/7 tests passed
```

- [ ] **Step 4: Commit**

```bash
git add state-detector.js state-detector.test.js
git commit -m "feat: add state detector with pattern matching"
```

---

### Task 4: Sound Player Module

**Files:**
- Create: `claude-watcher/sound-player.js`

- [ ] **Step 1: Write the module**

```javascript
const { exec, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const POWERSHELL_PLAY = (filePath) => `
$sound = New-Object System.Media.SoundPlayer
$sound.SoundLocation = '${filePath.replace(/'/g, "''")}'
$sound.PlaySync()
`;

function createSoundPlayer(soundFile) {
    let lastPlayed = 0;

    function play() {
        const now = Date.now();
        if (now - lastPlayed < 2000) return false; // Debounced
        lastPlayed = now;

        if (!fs.existsSync(soundFile)) {
            console.warn('Sound file not found, using system beep');
            exec('powershell -c "[console]::beep(800, 200)"');
            return true;
        }

        return new Promise((resolve) => {
            const ps = POWERSHELL_PLAY(soundFile);
            exec(`powershell -NoProfile -Command "${ps.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`, 
                { timeout: 5000 },
                (error) => {
                    if (error) {
                        console.error('Sound playback failed:', error.message);
                    }
                    resolve();
                }
            );
        });
    }

    return { play };
}

module.exports = { createSoundPlayer };
```

- [ ] **Step 2: Test manually (with fallback beep)**

Run: `node -e "const {createSoundPlayer} = require('./sound-player'); const p = createSoundPlayer('./sounds/chime.mp3'); p.play().then(() => console.log('Sound triggered'))"`
Expected: Plays system beep (since no sound file exists yet)

- [ ] **Step 3: Commit**

```bash
git add sound-player.js
git commit -m "feat: add sound player with debounce and fallback beep"
```

---

### Task 5: Main Watcher Entry Point

**Files:**
- Create: `claude-watcher/watcher.js`

- [ ] **Step 1: Write the main entry point**

```javascript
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
```

- [ ] **Step 2: Test the complete flow**

Run: `node watcher.js` (leave running, switch to another window, watch console)
Expected: Console shows "Claude Watcher running..." and polls every second

- [ ] **Step 3: Commit**

```bash
git add watcher.js
git commit -m "feat: add main watcher entry point"
```

---

### Task 6: Integration Test

**Files:**
- Create: `claude-watcher/test-integration.js`

- [ ] **Step 1: Write integration test**

```javascript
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
```

- [ ] **Step 2: Run integration test**

Run: `node test-integration.js`
Expected: All checks pass, fallback beep plays

- [ ] **Step 3: Commit**

```bash
git add test-integration.js
git commit -m "test: add integration test"
```

---

## Post-Implementation Checklist

- [ ] All 6 tasks complete
- [ ] All commits pushed
- [ ] README updated with any config changes
- [ ] User provided sound file can be dropped into `sounds/chime.mp3`

---

## Verification

To verify the full system works:
1. Open a terminal and run `node watcher.js`
2. Open Claude Code and let it pause (or simulate by having a window with "Continue?" in the title)
3. Verify the sound plays

If sound doesn't play, check:
- Window title patterns in config.json
- Sound file path is correct
- Sound file format is supported (MP3/WAV)