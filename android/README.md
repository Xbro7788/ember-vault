# 安卓打包与 OTA

应用包名为 `com.vault.ember`，最低要求 Android 7.0。网页和资源封装在 APK 中，游戏可离线运行。

打包使用 JDK、Android SDK Platform 35 和 Build Tools 35。请使用首个分发版本的同一份签名密钥，并通过环境变量 `VAULT_KEYSTORE_PASSWORD` 提供密码。每次发布提高 `VersionCode`。

```powershell
.\android\build.ps1 -PlatformJar '<SDK>\platforms\android-35\android.jar' `
  -BuildTools '<SDK>\build-tools\35.0.0' -Keystore '<私有目录>\ember-vault.p12' `
  -OutDir '.\release' -VersionCode 4 -VersionName '1.1.1'
```

GitHub Pages 从 `main` 分支的仓库根目录发布。将签名后的 APK 和 `update.json` 提交到 `release/`，并将 `index.html` 的 Android 下载入口指向新版 APK。安卓游戏主菜单的「检查更新」默认使用该发布目录的 HTTPS 清单。应用会验证版本号、包名、签名及 SHA-256，再调用系统安装器。首次从应用安装时，Android 可能要求允许该应用安装 APK。

请私下备份签名文件和对应密码。公开发布目录只需要 APK 和清单。
