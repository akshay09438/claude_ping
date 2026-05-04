const { exec } = require('child_process');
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
        if (now - lastPlayed < 2000) return Promise.resolve(false); // Debounced
        lastPlayed = now;

        if (!fs.existsSync(soundFile)) {
            console.warn('Sound file not found, using system beep');
            exec('powershell -c "[console]::beep(800, 200)"');
            return Promise.resolve(true);
        }

        return new Promise((resolve) => {
            const ps = POWERSHELL_PLAY(soundFile);
            exec(`powershell -NoProfile -Command "${ps.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`,
                { timeout: 5000 },
                (error) => {
                    if (error) {
                        console.error('Sound playback failed:', error.message);
                    }
                    resolve(true);
                }
            );
        });
    }

    return { play };
}

module.exports = { createSoundPlayer };