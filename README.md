# Claude Watcher

Plays a sound when Claude Code pauses for input.

## Setup

1. Drop your sound file as `sounds/chime.wav` (WAV, MP3, or OGG)
2. Run: `node watcher.js`

## Configuration

Edit `config.json` to customize:
- Detection patterns (regex-like matching on window title)
- Poll interval (default: 1000ms)
- Sound file path

## Quit

Press `Ctrl+C` to stop.