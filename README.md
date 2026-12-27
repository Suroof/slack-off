# Desk Messages · 摸鱼消息工作台

把刷抖音、逛小红书藏进「飞书 / Codex / 企业微信」界面里的 Electron 桌面应用。界面、聊天内容和头像名字都能直接改，摸鱼时一眼看上去就是普通工作窗口。

<p align="center">
  <img src="docs/screenshots/skin-feishu.png" width="32%" alt="飞书外观" />
  <img src="docs/screenshots/skin-codex.png" width="32%" alt="Codex 外观" />
  <img src="docs/screenshots/skin-wecom.png" width="32%" alt="企业微信外观" />
</p>

## 下载安装

到 [Releases](https://github.com/Suroof/slack-off/releases) 页面下载对应系统的安装包，双击安装即可：

- **Windows**：`Desk-Messages-Setup-x.y.z.exe`
- **macOS**：`Desk-Messages-x.y.z-mac-arm64.dmg`（Apple 芯片）或 `-mac-x64.dmg`（Intel 芯片）
- **Linux**：`Desk-Messages-x.y.z-linux-x86_64.AppImage` 或 `Desk-Messages-x.y.z-linux-amd64.deb`

> 安装包未做代码签名：Windows 首次运行若提示「已保护你的电脑」，点 **更多信息 → 仍要运行**；macOS 首次打开请右键应用 → **打开**。

## 切换皮肤

点左上角的 **＋** 按钮，在菜单里选 **飞书外观 / Codex / 企业微信**，界面会自动刷新成对应皮肤。三套皮肤的数据各自独立保存，互不影响。

![切换皮肤](docs/screenshots/skin-menu.png)

## 账号登录与换号

抖音和小红书直接使用网页扫码登录，登录一次后会一直保持：

1. 点左上角头像，在面板里选好 **内容来源**（抖音 / 小红书），点 **账号登录**
2. 在弹出的页面里正常扫码登录即可
3. **换号**：在账号登录页面退出登录后重新扫码；如果退不出来，先完全退出应用，再删除对应目录后重启扫码：
   - Windows：`%APPDATA%\desk-messages\Partitions\video`（抖音）、`xhs`（小红书）
   - macOS：`~/Library/Application Support/desk-messages/Partitions/`
   - Linux：`~/.config/desk-messages/Partitions/`

![登录入口](docs/screenshots/login.png)

## 编辑内容

点聊天右上角的 **编辑**（Codex 皮肤是铅笔图标）进入编辑模式，可以直接修改标题、群公告、发言人、消息文字、卡片标题，点击头像可以更换头像；消息还会出现删除按钮。改完点 **完成** 或按 `Esc` 退出。

飞书和企业微信还可以点右上角 **…** → **群设置**：里面有 **编辑名称、头像和消息** 和 **管理聊天记录** 两个入口。聊天记录面板会列出当前会话的全部消息，点垃圾桶可删掉某一条，点 **＋ 新增** 可补一条记录（发送人、时间、内容都能自己填），按平时的群聊来模拟即可。

修改只保存在当前皮肤，按皮肤分开存储。

<p align="center">
  <img src="docs/screenshots/edit-mode.png" width="32%" alt="飞书编辑模式" />
  <img src="docs/screenshots/edit-mode-wecom.png" width="32%" alt="企业微信编辑模式" />
  <img src="docs/screenshots/edit-mode-codex.png" width="32%" alt="Codex 编辑模式" />
</p>

<p align="center">
  <img src="docs/screenshots/chat-records.png" width="49%" alt="飞书管理聊天记录" />
  <img src="docs/screenshots/chat-records-wecom.png" width="49%" alt="企业微信管理聊天记录" />
</p>

## 快捷键

- `F8`：立刻切回飞书客户端
- `Esc`：收起当前预览 / 退出编辑
- `Ctrl + K`：搜索当前联系人列表

## 运行

需要 Node.js（仓库使用 Electron 39），支持 Windows / macOS / Linux：

```bash
npm install
npm start
```

打包安装包（产物输出到 `dist/`）：

```bash
npm run dist:win     # Windows NSIS 安装包
npm run dist:mac     # macOS dmg / zip（需在 macOS 上打包）
npm run dist:linux   # Linux AppImage / deb
```

推送 `v*` 标签（如 `git tag v1.0.0 && git push origin v1.0.0`）会触发 GitHub Actions 自动构建三端安装包并发布到 Releases。
