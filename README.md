# 小小算法书 · 中文翻译版

> The Little Book of algorithms —— Simplified Chinese translation

这是 [little-book-of/algorithms](https://github.com/little-book-of/algorithms) 的 **中文翻译版本**，使用 [VitePress](https://vitepress.dev/) 构建。

**在线阅读**：<https://misterrabbit0w0.github.io/little-book-of-algorithms-zh/>

---

## 📜 归属与许可（请先读这一段）

本仓库是 **Duc-Tam Nguyen (2025)** 所著 _The Little Book of algorithms_ 的衍生翻译作品。

- **原作**：© 2025 **Duc-Tam Nguyen** · <https://github.com/little-book-of/algorithms>
- **原始许可证**：[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
- **本翻译**：© 2026 **MisterRabbit0w0**，**沿用与原作相同的** CC BY-NC-SA 4.0 许可证
- **本仓库变更**：见 [`NOTICE.md`](./NOTICE.md)

引用原作（BibTeX，来自上游）：

```bibtex
@book{Nguyen2025TLBoAlg,
  author = {Duc-Tam Nguyen},
  title  = {The Little Book of algorithms},
  year   = {2025},
  url    = {https://github.com/little-book-of/algorithms}
}
```

完整许可证文本见仓库内 [`LICENSE`](./LICENSE)（逐字照录自上游）。

---

## 为什么单独开一个仓库

本翻译最初内置在博客 [misterrabbit0w0.github.io](https://github.com/MisterRabbit0w0/misterrabbit0w0.github.io) 的 `_posts/` 目录中。但由于：

1. **内容体量大**：10 章正文 + 速查表，共计 ~16 万行 Markdown，严重拖慢 Hexo 构建；
2. **阅读体验**：书籍类内容更适合"章节目录 + 翻页 + 全文搜索"的文档站形态，而非时间轴博客；
3. **便于同步上游**：独立仓库更方便追踪原作的更新，也更清晰地标注归属与许可。

因此拆分为独立项目，博客侧通过"项目"页面链接回来。

---

## 本地开发

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建静态站点到 .vitepress/dist/
npm run build

# 本地预览生产构建
npm run preview
```

## 目录结构

```
.
├─ .vitepress/
│  └─ config.ts         # 站点配置（导航、侧边栏、搜索）
├─ .github/workflows/
│  └─ deploy.yml        # GitHub Pages 自动部署
├─ chapters/
│  ├─ 01.md ... 10.md   # 正文十章
├─ cheatsheet.md        # 速查表
├─ plan.md              # 翻译计划
├─ translators-word.md  # 译者的话
├─ index.md             # 首页（hero 布局）
├─ public/              # 静态资源（封面等）
├─ LICENSE              # CC BY-NC-SA 4.0（与上游完全一致）
├─ NOTICE.md            # 归属、变更说明
└─ package.json
```

## 贡献

发现翻译错误、排版问题或建议？欢迎：

- 直接 [提 Issue](https://github.com/MisterRabbit0w0/little-book-of-algorithms-zh/issues)
- 或 Fork + PR，每一页右下角有「在 GitHub 上编辑此页」的链接

涉及原文错误请直接向 [上游仓库](https://github.com/little-book-of/algorithms) 反馈。

## 致谢

- 原作者：**Duc-Tam Nguyen**（[little-book-of/algorithms](https://github.com/little-book-of/algorithms)）—— 感谢用如此清晰的文字把算法讲明白
- 翻译：[MisterRabbit0w0](https://github.com/MisterRabbit0w0) · AI 协助初翻（deepseek-v3.2），人工校对中
