const { exec } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PS_SCRIPT = `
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

let cachedScript = null;

function getScriptPath() {
    if (cachedScript) return cachedScript;
    cachedScript = path.join(os.tmpdir(), 'claude-watcher-title.ps1');
    fs.writeFileSync(cachedScript, PS_SCRIPT, 'utf8');
    return cachedScript;
}

function getForegroundWindowTitle() {
    return new Promise((resolve, reject) => {
        const scriptPath = getScriptPath();
        exec(`powershell -NoProfile -ExecutionPolicy Bypass -File "${scriptPath}"`,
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