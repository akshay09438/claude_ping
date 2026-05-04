# Claude Watcher — PRD & Technical Architecture

## 1. Concept & Vision

A lightweight, background-resident agent that watches your Claude Code terminal and plays a custom sound whenever Claude pauses to ask you something. No UI, no distractions — just a silent guardian that ensures you never miss a prompt again.

**Core principle:** Minimal footprint, maximum reliability.

---

## 2. Problem Statement

When Claude Code awaits user input (confirmation, question response, permission), it pauses execution. Users who switch to other work often don't notice the pause until 5-10 minutes later, causing wasted time and context loss.

---

## 3. Solution

A single background process that:

1. Monitors the active terminal window title
2. Detects when Claude Code is in a "waiting for input" state
3. Plays a user-provided sound file
4. Continues monitoring indefinitely

---

## 4. User Experience

### Startup
- User launches the agent: `node watcher.js`
- Agent starts silently in background
- Console shows: `🎧 Claude Watcher running... Press Ctrl+C to stop.`

### Behavior
- When Claude Code pauses → sound plays once
- Agent immediately resumes monitoring (no blocking)
- If Claude pauses again → sound plays again

### Shutdown
- `Ctrl+C` or closing terminal gracefully exits
- No background persistence (intentional — user controls when it runs)

---

## 5. Technical Architecture

### Components

```
┌─────────────────────────────────────────────────────────┐
│                    Claude Watcher                        │
│                                                         │
│  ┌─────────────┐    ┌──────────────┐    ┌───────────┐  │
│  │  Window     │───▶│  State       │───▶│  Sound    │  │
│  │  Monitor    │    │  Detector    │    │  Player   │  │
│  └─────────────┘    └──────────────┘    └───────────┘  │
│         │                   │                  │        │
│         ▼                   ▼                  ▼        │
│  ┌─────────────────────────────────────────────────┐     │
│  │              Terminal Window Title             │     │
│  │         (Windows Terminal / cmd.exe)           │     │
│  └─────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────┘
```

### Module: Window Monitor
- **Responsibility:** Poll active window title every 1 second
- **Platform:** Windows (Win32 API via node-ffi or similar)
- **Output:** Current window title string

### Module: State Detector
- **Responsibility:** Pattern-match window titles for Claude waiting states
- **Detection patterns:**
  - Contains `"Continue?"`
  - Contains `"Awaiting Input"`
  - Contains `"Press Enter"`
  - Contains `"[yes/no]"`
  - Contains `"y/N"`
  - Starts with `"⚠"`
- **Output:** Boolean (is_waiting)

### Module: Sound Player
- **Responsibility:** Play the user-provided audio file
- **Tool:** Node.js `child_process.exec` with PowerShell (Windows) or `aplay` (Linux)
- **Fallback:** Embedded base64 chime if no file provided

---

## 6. File Structure

```
claude-watcher/
├── watcher.js          # Main entry point
├── window-monitor.js   # Windows title polling
├── state-detector.js   # Pattern matching
├── sound-player.js     # Audio playback
├── sounds/
│   └── chime.mp3       # User-provided sound (gitignored)
├── config.json         # Detection patterns (optional overrides)
├── README.md           # Quick start guide
└── package.json        # Dependencies (none — pure Node stdlib)
```

---

## 7. Configuration

### Default Detection Patterns (hardcoded, sensible defaults)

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
  "soundFile": "./sounds/chime.mp3"
}
```

### User Overrides
Users can create `config.json` in the same directory to override patterns or sound file.

---

## 8. Error Handling

| Scenario | Behavior |
|----------|----------|
| Sound file missing | Fall back to system beep |
| Window title unreadable | Log warning, continue polling |
| Audio playback fails | Log error, don't block monitoring |
| Multiple rapid pauses | Debounce: play sound max once per 2 seconds |

---

## 9. Constraints & Non-Goals

**In scope:**
- Windows platform (primary use case)
- Single sound file support
- Configurable detection patterns

**Out of scope:**
- macOS/Linux support (can add later)
- Multiple sound files / sound randomization
- Visual notifications / tray icon
- Auto-start on login
- Integration with Claude Code itself (no official API)

---

## 10. Success Criteria

- [ ] Agent launches without errors
- [ ] Sound plays within 2 seconds of Claude pausing
- [ ] Sound plays for each pause event (not just first)
- [ ] No CPU/memory issues from long-running process
- [ ] User can provide their own sound file

---

## 11. Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Runtime | Node.js 24 | Already available on user's system |
| Audio | PowerShell `PlaySound` | No external dependencies |
| Window Title | PowerShell `Get-Title` | Windows API via command line |
| Config | JSON file | No parsing library needed |