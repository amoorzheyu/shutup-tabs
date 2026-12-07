# 贡献与发布指南 · Contributing & Release

感谢关注「闭嘴吧网页 · shutup-tabs」！本项目无构建步骤、无第三方运行依赖，欢迎提 Issue 或 PR。

## 运行测试

需要 Node.js 18+，无需执行 `npm install`：

```bash
npm test
```

## 浏览器内回归检查清单

提交涉及核心逻辑或界面交互的改动前，建议在 Chrome / Edge 中完成以下手动验证：

- 播放声音后切换「一直静音 / 关闭」，确认立即静音并仅恢复由本扩展静音的标签页；
- 用户预先手动静音的标签页，在关闭全局静音后应继续保持静音；
- 静音生效期间用户手动解除单个标签页的静音，本次会话内不再被强制重新静音；
- 将当前网站加入白名单后立即恢复声音，移出白名单后恢复受控；
- 跨午夜时段、法定调休补班日、自定义快捷键及浏览器重启后的状态恢复。

## 版本发布流程

1. 同步更新 `manifest.json` 与 `package.json` 中的 `version` 字段；
2. 在 `releases/v<版本号>.md` 编写本次版本的发布说明；
3. 本地可运行 `npm run package` 预先验证打包（会在 `dist/` 生成扩展 ZIP 与 `SHA256SUMS.txt`，包内不包含测试、截图与发布脚本）；
4. 提交代码并推送对应版本标签：
   ```bash
   git tag v1.0.1
   git push origin main
   git push origin v1.0.1
   ```
5. GitHub Actions 会自动运行测试、校验版本号、打包并创建/更新对应的 GitHub Release。
