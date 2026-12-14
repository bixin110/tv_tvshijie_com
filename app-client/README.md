# 良家影视客户端

首次打开，在绑定页输入 HTTPS 站点网址，再点「保存并打开」。应用会保存最近使用的站点，下次启动可直接从列表打开或添加新地址。进入站点后，使用该站点的密码和验证码完成登录。若 WebView 或浏览器支持密码管理 API，登录页可在验证成功后请求保存密码。

## 构建

先在本目录执行 `npm ci`、`npm test` 和 `npm run prepare:assets`。安装各平台所需的 Rust、系统工具及 SDK，参见 [Tauri 构建环境](https://v2.tauri.app/start/prerequisites/)。

| 平台 | 构建命令与产物 |
| --- | --- |
| Windows | `npm run tauri -- build --bundles nsis` 生成 EXE 安装包 |
| macOS | `npm run tauri -- build --bundles dmg` 生成 DMG |
| Linux | `npm run tauri -- build --bundles deb,appimage` 生成 DEB 和 AppImage |
| Android | 先执行 `npm run tauri -- android init`，然后执行 `npm run tauri -- android build --debug --apk` 生成可试装的调试 APK |
| iPhone 和 iPad | 在 macOS 上执行 `npm run tauri -- ios init`，再通过 Xcode 配置团队和签名后归档。真机安装需要 [Apple 签名配置](https://v2.tauri.app/distribute/sign/ios/) |

也可在 GitHub Actions 中手动运行 **Build TVShiJie clients**，从对应运行记录下载构建产物。iOS 工作流产物面向模拟器。
