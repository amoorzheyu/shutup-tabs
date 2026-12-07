<div align="center">
  <img src="icons/icon128.png" width="84" height="84" alt="闭嘴吧网页 Logo" />
  <h1>闭嘴吧网页 · shutup-tabs</h1>
  <p>
    <strong>一键让吵闹的网页闭嘴</strong><br />
    轻盈、精致、支持定时与中国法定上班日（含调休）的 Chrome / Edge 全局静音扩展
  </p>

  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-275841?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Browser-Chrome%20%7C%20Edge-4285F4?style=flat-square" alt="Chrome & Edge" />
    <img src="https://img.shields.io/badge/Dependencies-Zero-fddf6d?style=flat-square&labelColor=23201e" alt="Zero Dependencies" />
    <img src="https://img.shields.io/badge/License-MIT-6e1742?style=flat-square" alt="MIT License" />
  </p>

  <p>
    <b>简体中文</b> · <a href="README.en.md">English</a>
  </p>

  <p>
    <a href="#-核心特性">核心特性</a> ·
    <a href="#-界面预览">界面预览</a> ·
    <a href="#-安装方式">安装方式</a> ·
    <a href="#-快捷键">快捷键</a> ·
    <a href="#-权限与隐私">权限与隐私</a> ·
    <a href="#-开发与验证">开发与验证</a>
  </p>
</div>

---

## ✨ 核心特性

- **三态极简控制**：在「**关闭** / **一直静音** / **定时静音**」三种模式间一键切换，状态清晰无歧义；静音规则即时作用于已有与新开标签页。
- **昼夜情绪反馈**：未静音时为通透奶油日间画布，静音瞬间切换为静谧曜石深夜主题，配合 3D 抛币翻转的「拉链闭嘴」表情与实时已静音标签页计数。
- **懂中国法定上班日的定时静音**：
  - 支持添加多个时间段、跨天时间段（按开始当天判断生效日，相同起止时间自动忽略）；
  - 支持「每天」「周一至周五」「法定上班日（含调休）」三种日期模式；
  - 内置 **2025–2027** 年度节假日数据，开箱即用；后台自动并发更新，断网也不受影响。
- **克制的静音归属与白名单**：
  - 一键将当前网站加入白名单，按完整域名精确放行；
  - **仅恢复本扩展静音的标签页**，绝不误开用户原本手动静音的页面；
  - 静音期间若你手动解除某个标签页的静音，本次浏览器会话内将尊重你的选择不再强制静音，关闭标签页后自动清除记录。
- **自定义快捷键 & 中英双语**：支持 3 项常用快捷动作（默认不占用按键，按需自定），面板内置「跟随系统 / 中文 / English」实时切换。
- **零构建 · 零依赖**：纯原生 HTML / CSS / ES Modules，无需打包工具，无任何第三方运行依赖。

---

## 🖼️ 界面预览

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/zh-light.png" alt="日间模式 - 允许网页发声" width="300" /><br />
      <sub><b>未静音（日间）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/zh-dark.png" alt="深夜模式 - 世界安静了" width="300" /><br />
      <sub><b>一直静音（深夜）</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="docs/zh-schedule.png" alt="定时静音 - 法定上班日" width="300" /><br />
      <sub><b>定时静音（法定上班日）</b></sub>
    </td>
    <td align="center" width="50%">
      <img src="docs/zh-settings.png" alt="设置 - 语言与快捷键" width="300" /><br />
      <sub><b>设置（语言 & 快捷键）</b></sub>
    </td>
  </tr>
</table>

---

## 📦 安装方式

本扩展无需构建，直接以「加载已解压的扩展程序」方式安装即可：

1. **获取代码**
   ```bash
   git clone https://github.com/amoorzheyu/shutup-tabs.git
   ```
   也可在 [Releases](https://github.com/amoorzheyu/shutup-tabs/releases/latest) 下载 `shutup-tabs-v版本号.zip` 并解压。

2. **加载到浏览器**
   - Chrome 打开 `chrome://extensions`，Edge 打开 `edge://extensions`；
   - 开启右上角 **开发者模式**；
   - 点击 **加载已解压的扩展程序**，选择本项目的根目录；
   - 建议点击工具栏拼图图标，将「闭嘴吧网页」固定到工具栏方便一键控制。

---

## ⌨️ 快捷键

所有快捷键**默认均不绑定**，避免与系统或网页原有快捷键冲突。你可以在面板右上角点击 **设置 → 快捷键 → 去设置**（或直接访问 `chrome://extensions/shortcuts`）按需自定义：

| 快捷动作 | 命令标识 | 说明 |
| :--- | :--- | :--- |
| **全局静音 / 恢复** | `toggle-mute` | 在「一直静音」与「关闭」之间一键切换 |
| **开启 / 关闭定时** | `toggle-schedule` | 快速开启或关闭「定时静音」模式 |
| **加入 / 移出白名单** | `toggle-whitelist` | 将当前激活标签页的域名加入或移出白名单 |

---

## 🔒 权限与隐私

本扩展**不注入任何页面脚本（无 `content_scripts`）**，**不收集、不上传任何浏览记录或个人数据**。所有权限仅用于核心静音功能：

| 权限 | 用途说明 |
| :--- | :--- |
| `tabs` | 读取标签页发声/静音状态与域名（用于白名单匹配），调用浏览器原生接口控制静音 |
| `storage` | 在本地保存你的配置与节假日缓存（`local`），在本次会话保存静音归属记录（`session`） |
| `alarms` | 在定时时段边界与午夜触发单次闹钟检查，并在休眠唤醒后重新同步状态 |
| `raw.githubusercontent.com`<br>`cdn.jsdelivr.net`<br>`fastly.jsdelivr.net` | 仅用于获取 [NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn) 的年度中国节假日 JSON 数据 |

<details>
<summary><b>展开查看节假日同步与降级机制</b></summary>

- 数据来源：[NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn)（MIT 协议），扩展内置 **2025–2027** 年度数据。
- 更新策略：后台并发请求 GitHub Raw、jsDelivr 与 Fastly 三个源，采用首个通过格式校验的结果并立即取消其余请求；同步范围为去年、今年、明年；成功或失败后均至少间隔 **24 小时** 才再次尝试，且全程不阻塞静音执行。
- 降级策略：网络更新失败时优先使用本地缓存 → 无缓存时使用内置数据 → 均不可用时自动按周一至周五执行，并在面板中温和提示。
- 时间基准：全部基于浏览器本地时间。

</details>

---

## 🛠️ 开发与验证

### 目录结构

```text
shutup-tabs/
├── manifest.json             # Manifest V3 扩展配置
├── background.js             # Service Worker：静音同步、闹钟调度、快捷键响应
├── popup/                    # 控制面板（HTML / CSS / JS）
├── utils/
│   ├── rules.js              # 定时、跨天、工作日与白名单判定纯函数
│   ├── holiday.js            # 多源并发节假日拉取与校验
│   ├── bundled-holidays.js   # 内置节假日数据导出
│   └── i18n.js               # 中英文双语文案
├── data/                     # 内置年度节假日原始数据
├── icons/                    # 16 / 32 / 48 / 128px 图标与 SVG 源文件
├── docs/                     # README 中英文预览截图
└── tests/                    # Node 原生单元测试
```

### 运行测试

需要 Node.js 18+，无需安装任何依赖：

```bash
npm test
```

### 浏览器内回归检查清单

- 播放声音后切换「一直静音 / 关闭」，确认立即静音并仅恢复由本扩展静音的标签页；
- 用户预先手动静音的标签页，在全局关闭静音后应继续保持静音；
- 静音生效期间用户手动解除单个标签页的静音，本次会话内不再被强制重新静音；
- 将当前网站加入白名单后立即恢复声音，移出白名单后恢复受控；
- 跨午夜时段、法定调休补班日、自定义快捷键及浏览器重启后的状态恢复。

---

## 🙏 致谢与开源协议

- 中国法定节假日与调休数据来自 [NateScarlet/holiday-cn](https://github.com/NateScarlet/holiday-cn)（MIT License）。
- 本项目基于 [MIT License](LICENSE) 开源，欢迎提 Issue 或 PR。

## 版本发布

运行 `npm run package` 可在 `dist/` 生成扩展 ZIP 和 SHA-256 校验文件。发布前同步修改 `manifest.json` 与 `package.json` 的版本号，可在 `releases/v版本号.md` 编写发布说明。提交后推送对应标签（例如 `git tag v1.0.1`、`git push origin v1.0.1`），GitHub Actions 会运行测试、校验版本、打包并发布 Release。ZIP 解压后即可加载，包内不包含测试、截图或发布脚本。
