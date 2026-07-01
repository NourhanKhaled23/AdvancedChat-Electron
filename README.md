<div align="center">

# AdvancedChat Desktop

### A Professional Real-Time Desktop Chat Application

[![Electron](https://img.shields.io/badge/Electron-32.x-47848F?logo=electron&logoColor=white)](https://electronjs.org)
[![.NET](https://img.shields.io/badge/.NET-8.0-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com)
[![SignalR](https://img.shields.io/badge/SignalR-8.0-FF6B35?logo=microsoftsignalr&logoColor=white)](https://learn.microsoft.com/aspnet/core/signalr/introduction)
[![SQLite](https://img.shields.io/badge/SQLite-3.x-003B57?logo=sqlite&logoColor=white)](https://sqlite.org)

*Real-time messaging, direct messages, and room management wrapped in a native desktop experience.*

</div>

---

## Features

- **Auth**: Registration and login via ASP.NET Core Identity.
- **Rooms**: Create, delete, and browse chat rooms.
- **Real-Time**: Instant messaging over WebSockets via SignalR.
- **Private DMs**: One-to-one direct messages.
- **Desktop Shell**: Native window with custom title bar.
- **Notifications**: Desktop toast and system tray alerts.
- **Message History**: SQLite persistence for chat history.

## Architecture

The Electron shell embeds and manages the full ASP.NET Core 8 backend process. This provides full feature parity with the web version while adding a native desktop experience layer.

## Installation

1. Download the installer from the Releases page.
2. Run the installer to set up the application.
3. Launch AdvancedChat from your Start Menu.

Portable versions are also available and require no installation.

## Development Setup

### Prerequisites
- Node.js 18.x or newer
- npm 9.x or newer
- .NET SDK 8.0

### Run Locally

```bash
git clone https://github.com/NourhanKhaled23/AdvancedChat-Desktop.git
cd AdvancedChat-Desktop
npm install
```

Publish the backend:
```bash
dotnet publish ../AdvancedChat.Web/AdvancedChat.Web.csproj -c Release -r win-x64 --self-contained true -o ./backend
```

Run in development mode:
```bash
npm start -- --dev
```

## License

This project is licensed under the MIT License.
