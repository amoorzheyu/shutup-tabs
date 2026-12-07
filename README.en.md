<div align="center">
  <img src="icons/icon128.png" width="84" height="84" alt="Shutup Tabs Logo" />
  <h1>Shutup Tabs · 闭嘴吧网页</h1>
  <p>
    <strong>Silence noisy browser tabs in one click</strong><br />
    A calm, lightweight Chrome / Edge Manifest V3 global mute extension with smart schedules and Chinese statutory workday support.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-275841?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-4285F4?style=flat-square" alt="Chrome & Edge" />
    <img src="https://img.shields.io/badge/Dependencies-Zero-fddf6d?style=flat-square&labelColor=23201e" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/License-MIT-6e1742?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <a href="README.md">简体中文</a> · <b>English</b>
  </p>

  <p>
    <a href="#-features">Features</a> ·
    <a href="#-preview">Preview</a> ·
    <a href="#-installation">Installation</a> ·
    <a href="#-shortcuts">Shortcuts</a> ·
    <a href="#-permissions--privacy">Privacy</a> ·
    <a href="#-development">Development</a>
  </p>
</div>

---

## ✨ Features

- **Clean 3-Mode Control**: Switch effortlessly between **Off**, **Always**, and **Schedule** — muting applies instantly to both existing and newly opened tabs.
- **Day & Night Atmospheric UI**: Warm cream daylight canvas when audio is allowed; smoothly dims into a serene obsidian-gold midnight theme when muted, paired with a 3D coin-flip zipper-mouth mascot and live muted tab count.
- **Flexible Scheduled Muting**:
  - Supports multiple time ranges and overnight ranges (evaluated against the start day; identical start/end times are ignored);
  - Three day modes: **Daily**, **Weekdays (Mon–Fri)**, and **CN Workdays** (including official Chinese holiday adjustments);
  - Ships with bundled **2025–2027** holiday data for offline reliability, plus automatic multi-source background updates.
- **Respectful Mute Ownership & Whitelist**:
  - One-click exact-hostname whitelist for the current site;
  - **Only unmutes tabs that were muted by this extension** — tabs you muted yourself stay muted;
  - If you manually unmute a tab during an active mute session, it stays ignored for the rest of that browser session and resets once closed.
- **Custom Shortcuts & Bilingual UI**: Three fixed keyboard shortcut actions (all unset by default) and instant **System / 中文 / English** language switching.
- **Zero Build · Zero Dependencies**: Pure vanilla HTML, CSS, and ES Modules with no build step and zero third-party runtime dependencies.

---

## 🖼️ Preview

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/en-light.png" alt="Daylight Mode - Audio Allowed" width="300" /><br />
      <sub><b>Audio Allowed (Light)</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/en-dark.png" alt="Midnight Mode - Peace & Quiet" width="300" /><br />
      <sub><b>Always Mute (Dark)</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/en-schedule.png" alt="Scheduled Mode - CN Workdays" width="300" /><br />
      <sub><b>Scheduled Muting</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/en-settings.png" alt="Settings - Language & Shortcuts" width="300" /><br />
      <sub><b>Settings (Language & Shortcuts)</b></sub>
    </td>
  </tr>
</table>

---

## 📦 Installation

No build step is required. Load the repository directly as an unpacked extension:

1. **Download the repository**
   ```bash
   git clone https://github.com/amoorzheyu/shutup-tabs.git
   ```
   Or download `shutup-tabs-vVERSION.zip` from [Releases](https://github.com/amoorzheyu/shutup-tabs/releases/latest) and extract it locally.

2. **Load in Chrome / Edge**
   - Open `chrome://extensions` (Chrome) or `edge://extensions` (Edge);
   - Enable **Developer mode** in the top-right corner;
   - Click **Load unpacked** and select this project directory;
   - Pin **Shutup Tabs** to your browser toolbar for one-click access.

---

## ⌨️ Shortcuts

All shortcuts are **unset by default** to avoid conflicting with your browser or web apps. Open **Settings → Shortcuts → Configure** (or go directly to `chrome://extensions/shortcuts`) to bind your preferred keys:

| Action | Command ID | Description |
| :--- | :--- | :--- |
| **Mute / Unmute All** | `toggle-mute` | Toggle between Always Mute and Off |
| **Toggle Schedule** | `toggle-schedule` | Enable or disable Scheduled Muting |
| **Toggle Site Whitelist** | `toggle-whitelist` | Add or remove the active tab's hostname from the whitelist |

---

## 🔒 Permissions & Privacy

This extension **injects zero content scripts** and **never collects or uploads browsing history or personal data**. Every permission is strictly scoped to core functionality:

| Permission | Purpose |
| :--- | :--- |
| `tabs` | Read tab audio/mute state and hostname (for whitelist matching) and mute/unmute via Chrome's native API |
| `storage` | Persist user settings and holiday cache (`local`), and track session-only mute ownership (`session`) |
| `alarms` | Schedule exact boundary checks at time-range edges and midnight, and re-sync after system wake |
| `raw.githubusercontent.com`<br>`cdn.jsdelivr.net`<br>`fastly.jsdelivr.net` | Fetch annual Chinese statutory holiday JSON from [NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn) |

<details>
<summary><b>Holiday sync & fallback details</b></summary>

- Data source: [NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn) (MIT), with **2025–2027** bundled locally.
- Sync strategy: Concurrently races GitHub Raw, jsDelivr, and Fastly; uses the first validated response and aborts the rest. Syncs previous, current, and next year with a minimum **24-hour** cooldown on both success and failure, without blocking tab muting.
- Fallback order: Local cache → bundled data → Mon–Fri weekday fallback (with a gentle notice in the popup).
- All schedule evaluations use the browser's local time.

</details>

---

## 🛠️ Development

### Project Structure

```text
shutup-tabs/
├── manifest.json             # Manifest V3 extension manifest
├── background.js             # Service worker: mute sync, alarms, shortcut commands
├── popup/                    # Popup UI (HTML / CSS / JS)
├── utils/
│   ├── rules.js              # Pure functions for schedules, workdays, and whitelist
│   ├── holiday.js            # Multi-source concurrent holiday fetcher & validator
│   ├── bundled-holidays.js   # Bundled 2025–2027 holiday exports
│   └── i18n.js               # Chinese & English localization strings
├── data/                     # Bundled raw holiday JSON files
├── icons/                    # 16 / 32 / 48 / 128px PNG icons & SVG source
├── docs/                     # README preview screenshots (ZH & EN)
└── tests/                    # Native Node.js unit tests
```

### Running Tests

Requires Node.js 18+ (no `npm install` needed):

```bash
npm test
```

### Manual Browser Verification Checklist

- Toggle Always Mute while a tab is playing audio and verify only extension-muted tabs are unmuted on turn-off;
- Verify pre-muted tabs remain muted after turning global mute off;
- Manually unmute a tab while global mute is active and confirm it stays unmuted for the rest of the session;
- Add/remove the current site from the whitelist and verify immediate audio state updates;
- Test overnight ranges, Chinese holiday adjustments, custom shortcuts, and browser restarts.

---

## 🙏 Acknowledgements & License

- Chinese statutory holiday data powered by [NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn) (MIT License).
- Released under the [MIT License](LICENSE). Issues and PRs are welcome!

## Releases

Run `npm run package` to produce the extension ZIP and SHA-256 checksum in `dist/`. Keep versions in `manifest.json` and `package.json` aligned. Optionally add release notes at `releases/vVERSION.md`. Commit and push a matching tag (for example, `git tag v1.0.1` and `git push origin v1.0.1`); GitHub Actions tests, validates, packages, and publishes the release. Extract the ZIP to load the extension. Tests, screenshots, and release scripts are excluded.
