# 一只落殇

一只落殇的水墨粒子个人主页，部署在 GitHub Pages，并同步到 EdgeOne 静态托管。

## 分支与发布

- 代码分支：`lsy`
- GitHub Pages：`https://yizhiluoshang.github.io/lsyun/`
- 自定义域名：`https://www.yizhiluoshang.cn/`

## 目录说明

- `index.html`：页面结构、SEO 元信息和结构化数据
- `app.js`：水墨粒子场景动画、访问量计数与 Service Worker 注册
- `styles.css`：水墨主题、深色模式、移动端适配与邮箱按钮样式
- `manifest.webmanifest`：PWA 安装清单
- `sw.js`：首页静态资源离线缓存（缓存版本更新后自动清理旧缓存）
- `edgeone.json`：EdgeOne 跳转规则与安全响应头配置
- `mashan-subset.ttf`：页面书法字体子集
- `og-cover.jpg`：社交分享封面

## 静态资源

`.nojekyll` 用于确保 GitHub Pages 原样复制静态文件，不经过 Jekyll 处理。
