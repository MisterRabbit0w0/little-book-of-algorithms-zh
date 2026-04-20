import { defineConfig } from 'vitepress'

// 把 { } 转成 HTML 实体，让 Vue 3.4+ 的 {prop} shorthand 和 {{ }} 插值
// 都无法在 text 节点里触发。[ ] 保留——Vue 原生不会把方括号当指令。
function escapeTemplateChars(s: string): string {
  return s.replace(/[{}]/g, (m) => (m === '{' ? '&#123;' : '&#125;'))
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
  lang: 'zh-CN',
  title: '小小算法书',
  description: 'The Little Book of Algorithms · 中文翻译版',

  // 若部署到 https://misterrabbit0w0.github.io/little-book-of-algorithms-zh/
  // 请把 base 改为 '/little-book-of-algorithms-zh/'
  // 若部署到独立域名 / repo 根，保持 '/'
  base: '/book/',

  lastUpdated: true,
  cleanUrls: true,

  // README.md / NOTICE.md 是给 GitHub 仓库页看的，不作为站点路由
  srcExclude: ['README.md', 'NOTICE.md'],

  // 忽略死链接：
  //   - 原作中的 ./x 等占位链接（少数未修复）
  //   - ./LICENSE 等 GitHub 侧才生效的仓库相对链接
  ignoreDeadLinks: [
    /^\.\/x/,
    /^\.\/LICENSE$/,
    /^\.\/NOTICE\.md$/,
  ],

  head: [
    ['meta', { name: 'theme-color', content: '#f472b6' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:title', content: '小小算法书 · 中文版' }],
  ],

  // markdown 渲染配置
  markdown: {
    config: (md) => {
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      // Vue 3.4+ 把 `{varName}` 当成 v-bind shorthand，与 `{{ }}` 合称插值。
      // 书里大量出现：
      //   - LaTeX：`\mathrel{{-}{=}}`
      //   - C/C++：`{{0,0},{1,1}}`
      //   - Python：`[[0]*n]`
      //   - 自然文本：`不连通图 {A–B}, {C–D}`、`子集 {1,2,3}` 等
      // 这些都会让 Vue 模板解析器报错。
      //
      // 策略：在 markdown-it 的 core 层遍历所有 inline 的 text 子 token，把
      // `{` `}` 转成 HTML 实体 `&#123;` / `&#125;`。浏览器正常显示为 `{` `}`，
      // Vue 解析器不会再把它们当插值/指令。
      // 代码块 (fence / code_inline) 是独立 token 类型，不会被这里影响——它们
      // 的花括号通过下面的 `v-pre` 包裹保护。
      // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
      md.core.ruler.after('inline', 'escape_curlies', (state) => {
        for (const tok of state.tokens) {
          if (tok.type === 'inline' && tok.children) {
            for (const child of tok.children) {
              if (child.type === 'text') {
                child.content = escapeTemplateChars(child.content)
              }
            }
          }
        }
      })

      // fenced code block：整段用 <div v-pre> 包起来，Vue 直接跳过
      const defaultFence = md.renderer.rules.fence!
      md.renderer.rules.fence = (tokens, idx, options, env, self) => {
        const rendered = defaultFence(tokens, idx, options, env, self)
        return `<div v-pre>${rendered}</div>`
      }
      // inline code：加 v-pre 属性 + HTML escape
      md.renderer.rules.code_inline = (tokens, idx) => {
        const token = tokens[idx]
        return `<code v-pre>${md.utils.escapeHtml(token.content)}</code>`
      }
    },
  },

  // 备注：数学渲染（$...$、$$...$$）
  // -------------------------------
  // 使用**客户端** KaTeX 渲染：在 .vitepress/theme/index.ts 里，每次路由
  // 切换后扫描正文 text 节点里的 `$...$` / `$$...$$` / `\(...\)` / `\[...\]`，
  // 就地替换为 KaTeX 渲染结果。
  //
  // 为什么不用构建期渲染？
  //   markdown-it-katex 输出 MathML 会触发 Vue HTML 解析器边界 bug（自闭合
  //   标签、属性名里含非 ASCII 等），整页 v-pre 也压不住。客户端渲染彻底
  //   绕开 Vue 解析阶段。
  //
  // 注意：上面 escapeTemplateChars 会把 `{` / `}` 转成 HTML 实体。浏览器
  // 拿 textContent 会自动解码回 `{` / `}`，KaTeX 看到的仍是正确的 LaTeX
  // 源码，不受影响。

  themeConfig: {
    logo: '📘',
    siteTitle: '小小算法书',

    nav: [
      { text: '首页', link: '/' },
      { text: '正文', link: '/chapters/01' },
      { text: '速查表', link: '/cheatsheet' },
      {
        text: '关于',
        items: [
          { text: '译者的话', link: '/translators-word' },
          { text: '翻译计划', link: '/plan' },
          { text: '原作仓库', link: 'https://github.com/little-book-of/algorithms' },
        ],
      },
    ],

    sidebar: {
      '/': [
        {
          text: '开始',
          items: [
            { text: '首页', link: '/' },
            { text: '译者的话', link: '/translators-word' },
            { text: '翻译计划', link: '/plan' },
          ],
        },
        {
          text: '正文',
          collapsed: false,
          items: [
            { text: '第 1 章 · 算法基础',            link: '/chapters/01' },
            { text: '第 2 章 · 排序与搜索',          link: '/chapters/02' },
            { text: '第 3 章 · 数据结构实战',        link: '/chapters/03' },
            { text: '第 4 章 · 图算法',              link: '/chapters/04' },
            { text: '第 5 章 · 动态规划',            link: '/chapters/05' },
            { text: '第 6 章 · 算法中的数学',        link: '/chapters/06' },
            { text: '第 7 章 · 字符串与文本算法',    link: '/chapters/07' },
            { text: '第 8 章 · 几何、图形与空间',    link: '/chapters/08' },
            { text: '第 9 章 · 系统、数据库与分布式',link: '/chapters/09' },
            { text: '第 10 章 · AI、ML 与优化',       link: '/chapters/10' },
          ],
        },
        {
          text: '附录',
          collapsed: false,
          items: [
            { text: '速查表', link: '/cheatsheet' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/MisterRabbit0w0/little-book-of-algorithms-zh' },
    ],

    outline: {
      level: [2, 3],
      label: '本页目录',
    },

    docFooter: {
      prev: '上一章',
      next: '下一章',
    },

    lastUpdatedText: '最近更新',

    editLink: {
      pattern: 'https://github.com/MisterRabbit0w0/little-book-of-algorithms-zh/edit/main/:path',
      text: '在 GitHub 上编辑此页',
    },

    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索', buttonAriaLabel: '搜索文档' },
              modal: {
                noResultsText: '无结果',
                resetButtonTitle: '清除',
                footer: {
                  selectText: '选择',
                  navigateText: '切换',
                  closeText: '关闭',
                },
              },
            },
          },
        },
      },
    },

    footer: {
      message: '基于 <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh">CC BY-NC-SA 4.0</a> 许可协议发布',
      copyright: '翻译 © 2026 MisterRabbit0w0 · 原作 © 2025 Duc-Tam Nguyen',
    },
  },
})
