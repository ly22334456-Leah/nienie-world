# 捏捏世界 · Squishy World

[直接在线试玩](https://ly22334456-leah.github.io/nienie-world/)

这是原始《捏捏世界》的 GitHub 免费托管版。网页、渲染、物理和游戏数据位于 GitHub Pages；六个原始 GLB、六个预览 GLB 和两份专用绑定数据通过同一公开仓库的 [GitHub Release](https://github.com/ly22334456-Leah/nienie-world/releases/tag/models-v1) 按需交付，不使用个人电脑或请求用户的 GitHub 凭据。

- 原模保持原文件，不经二次压缩。原模加载失败时网页会报错重试，不会用预览模型冒充加载成功。
- 首次进入某件模型时可能需要下载较大的文件。GitHub Release 下载链接包含 UTF-8 文件名和中文字符，部分浏览器即使接受二进制数据也可能无法直接使用 `arrayBuffer()`；如遇此问题，需要先修复资源交付。代码中的 `NienieModelMirrors` 是可选的 CORS 镜像入口，填入镜像 URL 时优先从镜像获取，尚未配置任何镜像。
- 摄像头识别如不可用，页面会说明；鼠标或触屏仍可游玩。Tripo 需要用户自己的凭据且直连第三方 API，不在本次验证范围内。
- 使用 GitHub 免费服务的公开仓库；免费服务的流量额度、构建与政策可能调整，不保证运营级 SLA。原模也可以通过 Release 单独下载。

本仓库不含源码压缩包和本机启动器。原发布版本仍保留在工作区。
