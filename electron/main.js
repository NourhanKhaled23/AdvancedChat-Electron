const { app, BrowserWindow, ipcMain, Menu, shell, dialog, nativeTheme } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');

// ─── Configuration ──────────────────────────────────────────────────────────
const BACKEND_PORT = 5017;
const BACKEND_HOST = `http://localhost:${BACKEND_PORT}`;
const MAX_BOOT_WAIT_MS = 45000;
const POLL_INTERVAL_MS = 500;
const IS_DEV = process.argv.includes('--dev');

// ─── State ───────────────────────────────────────────────────────────────────
let mainWindow = null;
let splashWindow = null;
let backendProcess = null;
let trayModule = null;

// ─── App Ready ───────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  nativeTheme.themeSource = 'dark';

  createSplashWindow();

  try {
    await startBackend();
    await waitForBackend();
    createMainWindow();
    initTray();
  } catch (err) {
    dialog.showErrorBox(
      'AdvancedChat — Startup Failed',
      `Could not start the backend server.\n\n${err.message}\n\nPlease reinstall the application.`
    );
    app.quit();
  }
});

// ─── Splash Window ───────────────────────────────────────────────────────────
function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 480,
    height: 320,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    resizable: false,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
  });

  splashWindow.loadFile(path.join(__dirname, '..', 'assets', 'splash.html'));
  splashWindow.center();
}

// ─── Main Window ─────────────────────────────────────────────────────────────
function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0f1117',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
    },
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
  });

  // Inject custom desktop CSS after page loads
  mainWindow.webContents.on('did-finish-load', () => {
    injectDesktopStyles();
    injectDesktopBehavior();
  });

  mainWindow.loadURL(BACKEND_HOST);

  mainWindow.once('ready-to-show', () => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    mainWindow.show();
    mainWindow.focus();
  });

  // Handle external links
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (!url.startsWith(BACKEND_HOST)) {
      shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  // Handle window close → minimize to tray
  mainWindow.on('close', (event) => {
    if (!app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
      if (trayModule) trayModule.showBalloon('AdvancedChat is running in the background.');
    }
  });

  mainWindow.on('closed', () => { mainWindow = null; });

  buildAppMenu();
}

// ─── Desktop CSS Injection ────────────────────────────────────────────────────
function injectDesktopStyles() {
  const css = `
    /* ── Custom Desktop Title Bar ── */
    body { padding-top: 40px !important; }

    #desktop-titlebar {
      position: fixed;
      top: 0; left: 0; right: 0;
      height: 40px;
      background: linear-gradient(135deg, #0f1117 0%, #1a1f2e 100%);
      border-bottom: 1px solid rgba(99, 102, 241, 0.2);
      display: flex;
      align-items: center;
      justify-content: space-between;
      z-index: 99999;
      -webkit-app-region: drag;
      user-select: none;
    }

    #desktop-titlebar .tb-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 16px;
      color: #c7d2fe;
      font-size: 13px;
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    #desktop-titlebar .tb-brand .tb-dot {
      width: 8px; height: 8px;
      border-radius: 50%;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      box-shadow: 0 0 8px rgba(99,102,241,0.6);
      animation: pulse-dot 2s ease-in-out infinite;
    }

    @keyframes pulse-dot {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.3); opacity: 0.7; }
    }

    #desktop-titlebar .tb-status {
      font-size: 11px;
      color: #4ade80;
      background: rgba(74,222,128,0.12);
      padding: 2px 10px;
      border-radius: 20px;
      border: 1px solid rgba(74,222,128,0.2);
    }

    #desktop-titlebar .tb-controls {
      display: flex;
      align-items: center;
      -webkit-app-region: no-drag;
    }

    #desktop-titlebar .tb-btn {
      width: 46px;
      height: 40px;
      border: none;
      background: transparent;
      color: #94a3b8;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 14px;
      transition: all 0.15s ease;
    }

    #desktop-titlebar .tb-btn:hover { background: rgba(255,255,255,0.08); color: #e2e8f0; }
    #desktop-titlebar .tb-btn.close:hover { background: #ef4444; color: white; }
    #desktop-titlebar .tb-btn.minimize:hover svg { color: #facc15; }
    #desktop-titlebar .tb-btn.maximize:hover svg { color: #22c55e; }

    /* ── Desktop Notification Badge ── */
    #desktop-notif-badge {
      position: fixed;
      top: 50px;
      right: 20px;
      background: linear-gradient(135deg, #6366f1, #8b5cf6);
      color: white;
      padding: 8px 16px;
      border-radius: 8px;
      font-size: 13px;
      font-weight: 500;
      box-shadow: 0 4px 20px rgba(99,102,241,0.4);
      z-index: 99998;
      display: none;
      animation: slide-in 0.3s ease;
    }

    @keyframes slide-in {
      from { transform: translateX(100px); opacity: 0; }
      to { transform: translateX(0); opacity: 1; }
    }
  `;

  mainWindow.webContents.insertCSS(css).catch(() => {});

  // Inject the title bar HTML
  mainWindow.webContents.executeJavaScript(`
    (function() {
      if (document.getElementById('desktop-titlebar')) return;
      const bar = document.createElement('div');
      bar.id = 'desktop-titlebar';
      bar.innerHTML = \`
        <div class="tb-brand">
          <div class="tb-dot"></div>
          AdvancedChat Desktop
          <span class="tb-status" id="tb-conn-status">● Connected</span>
        </div>
        <div class="tb-controls">
          <button class="tb-btn minimize" id="tb-min" title="Minimize">
            <svg width="10" height="1" viewBox="0 0 10 1" fill="currentColor"><rect width="10" height="1"/></svg>
          </button>
          <button class="tb-btn maximize" id="tb-max" title="Maximize/Restore">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="0.75" y="0.75" width="8.5" height="8.5" rx="1"/></svg>
          </button>
          <button class="tb-btn close" id="tb-close" title="Close">
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.5">
              <line x1="1" y1="1" x2="9" y2="9"/><line x1="9" y1="1" x2="1" y2="9"/>
            </svg>
          </button>
        </div>
      \`;
      document.body.insertBefore(bar, document.body.firstChild);

      document.getElementById('tb-min')?.addEventListener('click', () => window.electronAPI?.minimize());
      document.getElementById('tb-max')?.addEventListener('click', () => window.electronAPI?.maximize());
      document.getElementById('tb-close')?.addEventListener('click', () => window.electronAPI?.close());
    })();
  `).catch(() => {});
}

function injectDesktopBehavior() {
  // Desktop notifications for new messages
  mainWindow.webContents.executeJavaScript(`
    (function() {
      // Override Notification API to also use desktop tray
      const _Notification = window.Notification;
      window.Notification = function(title, opts) {
        window.electronAPI?.showNotification(title, opts?.body || '');
        return new _Notification(title, opts);
      };
      window.Notification.permission = 'granted';
      window.Notification.requestPermission = () => Promise.resolve('granted');

      // Keyboard shortcut: Ctrl+W → minimize (not close)
      document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'w') { e.preventDefault(); window.electronAPI?.minimize(); }
        if (e.ctrlKey && e.key === 'q') { e.preventDefault(); window.electronAPI?.close(); }
      });
    })();
  `).catch(() => {});
}

// ─── Backend Management ───────────────────────────────────────────────────────
function getBackendExePath() {
  const exeName = 'AdvancedChat.Web.exe';
  // In packaged app: resources/backend/
  const resourcesPath = process.resourcesPath || path.join(__dirname, '..', '..');
  const packaged = path.join(resourcesPath, 'backend', exeName);
  const dev = path.join(__dirname, '..', 'backend', exeName);

  if (fs.existsSync(packaged)) return packaged;
  if (fs.existsSync(dev)) return dev;
  throw new Error(`Backend executable not found.\nChecked:\n  ${packaged}\n  ${dev}`);
}

function startBackend() {
  return new Promise((resolve, reject) => {
    let exePath;
    try {
      exePath = getBackendExePath();
    } catch (err) {
      return reject(err);
    }

    const backendDir = path.dirname(exePath);
    const env = {
      ...process.env,
      ASPNETCORE_ENVIRONMENT: IS_DEV ? 'Development' : 'Production',
      DOTNET_NOLOGO: '1',
      DOTNET_CLI_TELEMETRY_OPTOUT: '1',
      DOTNET_RUNNING_IN_CONTAINER: '0',
    };

    // Pass URL via command-line argument (more reliable than env var in packaged apps)
    backendProcess = spawn(exePath, ['--urls', BACKEND_HOST], {
      cwd: backendDir,
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
      detached: false,
      windowsHide: true,
    });

    let resolved = false;

    backendProcess.stdout.on('data', (data) => {
      const text = data.toString();
      if (IS_DEV) process.stdout.write('[backend] ' + text);
      if (!resolved && (text.includes('Now listening on') || text.includes('Application started') || text.includes('Content root path'))) {
        resolved = true;
        resolve();
      }
    });

    backendProcess.stderr.on('data', (data) => {
      const text = data.toString();
      if (IS_DEV) process.stderr.write('[backend-err] ' + text);
    });

    backendProcess.on('error', (err) => reject(new Error(`Failed to spawn backend: ${err.message}`)));

    backendProcess.on('exit', (code, signal) => {
      if (!resolved) {
        reject(new Error(`Backend exited early with code ${code}`));
        resolved = true;
      } else if (code !== 0 && code !== null && mainWindow) {
        dialog.showErrorBox('Backend Crashed', `The chat server exited unexpectedly (code ${code}).`);
      }
    });

    // Fallback: resolve after 4 seconds if stdout detection fails (backend may have started quietly)
    setTimeout(() => { if (!resolved) { resolved = true; resolve(); } }, 4000);
  });
}

function waitForBackend() {
  return new Promise((resolve, reject) => {
    const start = Date.now();

    function poll() {
      http.get(BACKEND_HOST, (res) => {
        resolve();
      }).on('error', () => {
        if (Date.now() - start > MAX_BOOT_WAIT_MS) {
          reject(new Error(`Backend did not respond within ${MAX_BOOT_WAIT_MS / 1000}s`));
        } else {
          setTimeout(poll, POLL_INTERVAL_MS);
        }
      });
    }

    poll();
  });
}

// ─── System Tray ─────────────────────────────────────────────────────────────
function initTray() {
  try {
    const { createTray } = require('./tray');
    trayModule = createTray({
      iconPath: path.join(__dirname, '..', 'assets', 'tray-icon.png'),
      onShow: () => { if (mainWindow) { mainWindow.show(); mainWindow.focus(); } },
      onQuit: () => quitApp(),
    });
  } catch (e) {
    // Tray is optional
  }
}

// ─── App Menu ────────────────────────────────────────────────────────────────
function buildAppMenu() {
  const template = [
    {
      label: 'AdvancedChat',
      submenu: [
        { label: 'About AdvancedChat', click: showAbout },
        { type: 'separator' },
        { label: 'Hide Window', accelerator: 'CmdOrCtrl+W', click: () => mainWindow?.hide() },
        { label: 'Quit', accelerator: 'CmdOrCtrl+Q', click: quitApp },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
        { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        ...(IS_DEV ? [{ role: 'toggleDevTools' }] : []),
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Help',
      submenu: [
        { label: 'View on GitHub', click: () => shell.openExternal('https://github.com/NourhanKhaled23/AdvancedChat-Desktop') },
        { label: 'Report Issue', click: () => shell.openExternal('https://github.com/NourhanKhaled23/AdvancedChat-Desktop/issues') },
      ],
    },
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function showAbout() {
  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'About AdvancedChat',
    message: 'AdvancedChat Desktop',
    detail: `Version: ${app.getVersion()}\nBuilt with Electron + ASP.NET Core 8 + SignalR\n\nReal-time chat for the desktop.\n© 2024 NourhanKhaled23`,
    icon: path.join(__dirname, '..', 'assets', 'icon.ico'),
    buttons: ['OK'],
  });
}

// ─── IPC Handlers ────────────────────────────────────────────────────────────
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (mainWindow?.isMaximized()) mainWindow.unmaximize();
  else mainWindow?.maximize();
});
ipcMain.on('window:close', () => mainWindow?.hide());
ipcMain.on('window:quit', () => quitApp());
ipcMain.on('notification:show', (_, { title, body }) => {
  if (trayModule?.showBalloon) trayModule.showBalloon(`${title}: ${body}`);
});

// ─── App Lifecycle ────────────────────────────────────────────────────────────
function quitApp() {
  app.isQuitting = true;
  killBackend();
  app.quit();
}

function killBackend() {
  if (backendProcess && !backendProcess.killed) {
    try {
      process.kill(backendProcess.pid, 'SIGTERM');
      backendProcess.kill();
    } catch (_) {}
    backendProcess = null;
  }
}

app.on('window-all-closed', () => {
  // On Windows, keep app alive in tray
});

app.on('activate', () => {
  if (mainWindow) { mainWindow.show(); mainWindow.focus(); }
});

app.on('before-quit', () => {
  app.isQuitting = true;
  killBackend();
});

process.on('exit', killBackend);
process.on('SIGINT', () => { killBackend(); process.exit(0); });
process.on('SIGTERM', () => { killBackend(); process.exit(0); });
