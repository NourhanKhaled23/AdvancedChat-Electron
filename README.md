<div align="center">

# 💬 AdvancedChat Desktop

### A Professional Real-Time Desktop Chat Application

[![Electron](https://img.shields.io/badge/Electron-32.x-47848F?logo=electron&logoColor=white)](https://electronjs.org)
[![.NET](https://img.shields.io/badge/.NET-8.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com)
[![SignalR](https://img.shields.io/badge/SignalR-8.0-FF6B35?logo=microsoftsignalr&logoColor=white)](https://learn.microsoft.com/aspnet/core/signalr/introduction)
[![SQLite](https://img.shields.io/badge/SQLite-3.x-003B57?logo=sqlite&logoColor=white)](https://sqlite.org)
[![Platform](https://img.shields.io/badge/Platform-Windows%20x64-0078D4?logo=windows&logoColor=white)](https://github.com/NourhanKhaled23/AdvancedChat-Desktop/releases)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

*Real-time messaging, direct messages, and room management — all wrapped in a premium native desktop experience.*

</div>

---

## ✨ Features

| Category | Feature |
|---|---|
| 🔐 **Auth** | Registration & login via ASP.NET Core Identity (cookie-based, persisted) |
| 🏠 **Rooms** | Create, delete, and browse chat rooms with membership enforcement |
| ⚡ **Real-Time** | Instant messaging over WebSockets via SignalR — zero latency |
| 🔒 **Private DMs** | One-to-one direct messages between any two users |
| 🖥️ **Desktop Shell** | Native frameless window with custom title bar (minimize/maximize/close) |
| 🔔 **Notifications** | Desktop toast + system tray balloon for new messages |
| 🗄️ **System Tray** | Minimize to tray, keep running in background |
| 📋 **Message History** | Last 50 messages per room persisted in SQLite |
| 🌐 **REST API** | Full Swagger-documented REST API for auth and room management |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Electron Desktop Shell                        │
│                                                                 │
│  ┌──────────────┐    ┌────────────────────────────────────┐    │
│  │  Main Process│    │         BrowserWindow               │    │
│  │              │    │                                    │    │
│  │ • Spawns .NET│───▶│  http://localhost:5117             │    │
│  │ • Manages    │    │                                    │    │
│  │   lifecycle  │    │  ┌──────────────────────────────┐  │    │
│  │ • System Tray│    │  │   ASP.NET Core 8 Backend     │  │    │
│  │ • IPC Bridge │    │  │   ├─ Identity Auth            │  │    │
│  └──────────────┘    │  │   ├─ Razor MVC Views          │  │    │
│                      │  │   ├─ SignalR Hub (/chatHub)    │  │    │
│  ┌──────────────┐    │  │   ├─ REST API (Swagger)        │  │    │
│  │ Preload.js   │    │  │   └─ SQLite (EF Core 8)        │  │    │
│  │ (contextBridge│   │  └──────────────────────────────┘  │    │
│  │  IPC → UI)   │───▶│                                    │    │
│  └──────────────┘    └────────────────────────────────────┘    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

**Key design decision:** The Electron shell embeds and manages the full ASP.NET Core backend process. This provides 100% feature parity with the web version — same backend, same SignalR hub, same REST API — while adding a native desktop experience layer.

---

## 🛠️ Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Desktop Shell | [Electron](https://electronjs.org) | 32.x |
| Backend Framework | [ASP.NET Core MVC](https://docs.microsoft.com/aspnet/core/mvc/) | .NET 8 |
| Real-Time Messaging | [SignalR](https://learn.microsoft.com/aspnet/core/signalr/) | 8.0 |
| Database | [SQLite + EF Core](https://www.nuget.org/packages/Microsoft.EntityFrameworkCore.Sqlite/) | 8.x |
| Authentication | [ASP.NET Core Identity](https://learn.microsoft.com/aspnet/core/security/authentication/identity) | 8.x |
| Frontend | Bootstrap 5, Bootstrap Icons | 5.x |
| Packaging | [electron-builder](https://www.electron.build/) | 25.x |

---

## 📦 Installation

### Option 1: Download Installer (Recommended)

1. Go to the [Releases](https://github.com/NourhanKhaled23/AdvancedChat-Desktop/releases) page
2. Download `AdvancedChat-Setup-1.0.0.exe`
3. Run the installer — it will set up everything automatically
4. Launch **AdvancedChat** from the Start Menu or Desktop shortcut

### Option 2: Portable Version

1. Download `AdvancedChat-1.0.0-portable.exe`
2. Run directly — no installation required
3. All data is stored alongside the executable

---

## 🚀 Development Setup

### Prerequisites

- [Node.js](https://nodejs.org) ≥ 18.x
- [npm](https://npmjs.com) ≥ 9.x
- [.NET SDK 8.0](https://dotnet.microsoft.com/download/dotnet/8.0)
- Windows 10/11 x64

### Clone and Install

```bash
git clone https://github.com/NourhanKhaled23/AdvancedChat-Desktop.git
cd AdvancedChat-Desktop
npm install
```

### Build the .NET Backend

```bash
# Publish self-contained win-x64 backend
dotnet publish ../AdvancedChat.Web/AdvancedChat.Web.csproj \
  -c Release -r win-x64 --self-contained true \
  -o ./backend
```

> **Note:** You need the [AdvancedChat Web](https://github.com/NourhanKhaled23/AdvancedChat-Web) project checked out alongside this one, or adjust the path accordingly.

### Run in Development Mode

```bash
npm start -- --dev
```

This starts Electron with DevTools enabled and verbose backend logging.

### Build for Production

```bash
# Build NSIS installer + portable exe
npm run build

# Build installer only
npm run build:installer

# Build portable only
npm run build:portable
```

Output artifacts will be in the `dist/` directory.

---

## 📁 Project Structure

```
AdvancedChat-Desktop/
├── electron/
│   ├── main.js          # Main process: backend spawn, window management, IPC
│   ├── preload.js       # Context bridge: exposes safe APIs to renderer
│   └── tray.js          # System tray: icon, context menu, balloon notifications
├── assets/
│   ├── splash.html      # Boot splash screen (shown while .NET backend starts)
│   ├── icon.png         # App icon (PNG)
│   ├── icon.ico         # App icon (ICO, used by Windows)
│   ├── tray-icon.png    # System tray icon
│   └── installer.nsh    # NSIS installer customization
├── backend/             # Published .NET backend (self-contained, not in git)
├── package.json         # Electron + electron-builder configuration
├── .gitignore
└── README.md
```

---

## 🔌 API Reference

The embedded backend exposes a full REST API (Swagger UI available at `/swagger` in dev mode).

### Authentication

```
POST /api/auth/register   { email, password }     → 200 { email }
POST /api/auth/login      { email, password }     → 200 { email }
POST /api/auth/logout     [Authorized]            → 200
```

### Rooms

```
GET  /api/rooms                        [Auth] → 200 [ rooms ]
POST /api/rooms           { name, description } [Auth] → 200 { id, name }
POST /api/rooms/{id}/users { email }   [Auth] → 200 { message }
```

### SignalR Hub (`/chatHub`)

| Method | Parameters | Description |
|---|---|---|
| `JoinRoom` | `roomId: int` | Subscribe to receive room messages |
| `SendMessage` | `roomId: int, message: string` | Broadcast to all room members |
| `SendPrivateMessage` | `targetUserId: string, message: string` | DM a specific user |
| `GetRecentMessages` | `roomId: int` | Fetch last 50 messages |

**Client events:** `ReceiveMessage`, `ReceivePrivateMessage`, `SystemMessage`

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+W` | Minimize to system tray |
| `Ctrl+Q` | Quit application |
| `Enter` | Send message (in chat input) |
| `Shift+Enter` | New line in message |
| `Ctrl+R` | Reload window |
| `F11` | Toggle fullscreen |

---

## 🔧 Configuration

The backend uses `appsettings.json` (located in the `backend/` directory) for configuration:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "DataSource=app.db;Cache=Shared"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*"
}
```

The SQLite database (`app.db`) is automatically created on first launch in the `backend/` directory.

---

## 🐛 Troubleshooting

### App won't start / "Backend not found" error
- Ensure the `backend/` directory exists and contains `AdvancedChat.Web.exe`
- Re-run `dotnet publish` to regenerate the backend
- Run as administrator if you see permission errors

### Connection issues in chat
- Check Windows Firewall isn't blocking port `5117`
- Restart the application (Ctrl+Q, then relaunch)

### "Port already in use" error
- Another instance may be running. Check Task Manager for `AdvancedChat.Web.exe`
- Kill it and restart the desktop app

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to the branch: `git push origin feature/my-feature`
5. Open a Pull Request

Please follow [Conventional Commits](https://conventionalcommits.org) for commit messages.

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgements

- [Electron](https://electronjs.org) — The desktop shell framework
- [ASP.NET Core](https://asp.net) — Powerful web framework from Microsoft
- [SignalR](https://learn.microsoft.com/aspnet/core/signalr/) — Real-time WebSocket communication
- [Bootstrap](https://getbootstrap.com) — Frontend UI toolkit

---

<div align="center">

Built with ❤️ by [NourhanKhaled23](https://github.com/NourhanKhaled23)

[⭐ Star this repo](https://github.com/NourhanKhaled23/AdvancedChat-Desktop) · [🐛 Report Bug](https://github.com/NourhanKhaled23/AdvancedChat-Desktop/issues) · [💡 Request Feature](https://github.com/NourhanKhaled23/AdvancedChat-Desktop/issues)

</div>
