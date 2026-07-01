const { Tray, Menu, nativeImage, app } = require('electron');
const path = require('path');

let tray = null;

function createTray({ iconPath, onShow, onQuit }) {
  let icon;
  try {
    icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
      // Fallback: create a simple colored icon
      icon = nativeImage.createEmpty();
    }
  } catch (_) {
    icon = nativeImage.createEmpty();
  }

  tray = new Tray(icon);
  tray.setToolTip('AdvancedChat — Real-Time Chat');
  tray.setTitle('AdvancedChat');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open AdvancedChat',
      type: 'normal',
      click: onShow,
    },
    { type: 'separator' },
    {
      label: `Version ${app.getVersion()}`,
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Quit',
      type: 'normal',
      accelerator: 'CmdOrCtrl+Q',
      click: onQuit,
    },
  ]);

  tray.setContextMenu(contextMenu);

  // Double-click to show
  tray.on('double-click', onShow);
  tray.on('click', onShow);

  return {
    tray,
    showBalloon: (message) => {
      try {
        tray.displayBalloon({
          iconType: 'info',
          title: 'AdvancedChat',
          content: message,
        });
      } catch (_) {}
    },
  };
}

module.exports = { createTray };
