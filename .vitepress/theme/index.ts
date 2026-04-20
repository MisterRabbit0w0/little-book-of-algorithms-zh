// VitePress 主题入口：扩展默认主题 + 客户端 KaTeX 渲染
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme'
import { nextTick, watch } from 'vue'
import { useRoute } from 'vitepress'

// KaTeX 样式
import 'katex/dist/katex.min.css'

// ---------------------------------------------------------------
// 客户端 KaTeX 渲染
// ---------------------------------------------------------------
// 为什么放客户端？
//   构建期用 md-it-katex 会踩到 Vue HTML 解析器对 MathML 标签的边界 bug。
//   改成客户端渲染：Vue 把 `$...$` 当纯文本照搬到 DOM，等页面挂载后再
//   调用 katex.renderToString 把它们替换成真实公式。
//
// 在正文区 (.vp-doc) 扫描文本节点，按顺序匹配：
//   $$...$$    → display mode
//   \( ... \)  → inline mode
//   $...$      → inline mode （单美元符号）
// ---------------------------------------------------------------

async function renderMath(root: HTMLElement) {
  // 动态 import，不阻塞首屏
  const katex = (await import('katex')).default

  const BLOCK_RE = /\$\$([\s\S]+?)\$\$/g
  // 单美元符号：允许 1 字符及以上的公式内容（$a$、$M$）；避免误伤价格 $5
  // 分组结构（3 段）：
  //   前缀：(^|[^\\$])               不能是反斜杠或另一个 $
  //   公式内容：
  //     单字符：  [^\n$\\]           不能是换行/美元/反斜杠
  //     多字符：  [^\n$] ... [^\n$\\]  首字符可为 \（支持 $\mu$、$\frac{..}$），
  //                                    中间可含换行（支持跨行矩阵 $L=\bmatrix{...\n...}$），
  //                                    末字符不是反斜杠（防止 \$ 转义掉闭合 $）
  //   后缀：\$(?!\d)                  避免误伤 $5 价格
  const INLINE_RE = /(^|[^\\$])\$([^\n$\\]|[^\n$][^$]*?[^\n$\\])\$(?!\d)/g
  const BRACKET_INLINE_RE = /\\\(([\s\S]+?)\\\)/g
  const BRACKET_BLOCK_RE = /\\\[([\s\S]+?)\\\]/g

  // ---- Pass 0：规整含数学公式的容器（段落/表格/标题） ----
  // 问题 1：markdown-it 把 `$$ ... \\ ... $$` 中的 LaTeX 换行 `\\` 编译成 <br>，
  //         导致 `$$...$$` 被切成多个 text node。
  // 问题 2：markdown-it 把公式内部的 `_..._`（如 `$E[g^2]_{t-1}$`、`\sum_{i=1}^n`）
  //         当成 emphasis 解析成 <em>，把公式切成 3 段。<strong> 同理。
  //
  // 策略：判断容器是否"像数学"（含 $$ 或 $...\...$ 模式），若是：
  //   1) 把 <em>/<strong> 解包还原为 _..._ / **...**
  //   2) 把 <br> 改成 "\n"
  //   3) 调 normalize() 合并相邻文本节点
  // 这样 text walker 就能把整块公式作为一个文本节点整体匹配。
  const blockContainers = root.querySelectorAll(
    'p, li, blockquote, td, th, div, h1, h2, h3, h4, h5, h6',
  )
  blockContainers.forEach((el) => {
    const t = el.textContent || ''
    // 触发条件：含 $$ 或 含 $...\...$（有反斜杠的 inline，多半是 LaTeX 命令）
    const hasDisplay = t.includes('$$')
    const hasInlineLaTeX = /\$[^$]*\\[^$]*\$/.test(t)
    if (!hasDisplay && !hasInlineLaTeX) return
    // 跳过已是 katex 内部的
    if ((el as HTMLElement).closest('.katex, .math-block, .math-inline')) return

    // 解包 <em> → _..._，<strong> → **...**
    // 用 while 循环因为 replaceWith 后 querySelectorAll 已被消费完
    const unwrapTag = (tag: string, marker: string) => {
      // 重复查询直到没有该标签（处理嵌套）
      let guard = 0
      while (guard++ < 20) {
        const nodes = Array.from(el.querySelectorAll(tag))
        if (nodes.length === 0) break
        for (const child of nodes) {
          // 跳过已在 katex 内的
          if ((child as HTMLElement).closest('.katex, .math-block, .math-inline')) continue
          const frag = document.createDocumentFragment()
          frag.appendChild(document.createTextNode(marker))
          while (child.firstChild) frag.appendChild(child.firstChild)
          frag.appendChild(document.createTextNode(marker))
          child.replaceWith(frag)
        }
      }
    }
    unwrapTag('em', '_')
    unwrapTag('strong', '**')

    // 解包误匹配的 <a>（markdown-it 把 `dp[i-1](x)` 当成 `[label](href)` 链接）
    // 还原为 `[text](href)` 纯文本。跳过标题的 header-anchor。
    let guardA = 0
    while (guardA++ < 20) {
      const anchors = Array.from(el.querySelectorAll('a'))
      if (anchors.length === 0) break
      let didWork = false
      for (const a of anchors) {
        if (a.classList.contains('header-anchor')) continue
        if ((a as HTMLElement).closest('.katex, .math-block, .math-inline')) continue
        const href = a.getAttribute('href') || ''
        const frag = document.createDocumentFragment()
        frag.appendChild(document.createTextNode('['))
        while (a.firstChild) frag.appendChild(a.firstChild)
        frag.appendChild(document.createTextNode('](' + href + ')'))
        a.replaceWith(frag)
        didWork = true
      }
      if (!didWork) break
    }

    // <br> → "\n"
    el.querySelectorAll('br').forEach((br) => {
      br.replaceWith(document.createTextNode('\n'))
    })
    ;(el as HTMLElement).normalize()
  })

  // 只处理 .vp-doc 下、且不在代码块 / 已渲染公式 / 标签 / script 内
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      let p: Node | null = node.parentNode
      while (p && p !== root) {
        if (p.nodeType === 1) {
          const el = p as HTMLElement
          const tag = el.tagName
          if (tag === 'CODE' || tag === 'PRE' || tag === 'SCRIPT' || tag === 'STYLE') {
            return NodeFilter.FILTER_REJECT
          }
          if (el.classList.contains('katex') || el.classList.contains('katex-display')) {
            return NodeFilter.FILTER_REJECT
          }
        }
        p = p.parentNode
      }
      return /\$|\\\(|\\\[/.test(node.nodeValue || '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
    },
  })

  const targets: Text[] = []
  let n: Node | null
  while ((n = walker.nextNode())) targets.push(n as Text)

  for (const textNode of targets) {
    const original = textNode.nodeValue || ''
    if (!original) continue

    // 把文本拆成 [普通文本, {math: ..., display: bool}, 普通文本, ...]
    type Piece = string | { tex: string; display: boolean }
    const pieces: Piece[] = []
    let cursor = 0
    const matches: Array<{ start: number; end: number; tex: string; display: boolean }> = []

    // 优先匹配 block $$...$$ 和 \[...\]（防止被 inline 吃掉）
    for (const m of original.matchAll(BLOCK_RE)) {
      matches.push({ start: m.index!, end: m.index! + m[0].length, tex: m[1], display: true })
    }
    for (const m of original.matchAll(BRACKET_BLOCK_RE)) {
      matches.push({ start: m.index!, end: m.index! + m[0].length, tex: m[1], display: true })
    }
    // inline \(...\)
    for (const m of original.matchAll(BRACKET_INLINE_RE)) {
      if (!overlaps(matches, m.index!, m.index! + m[0].length)) {
        matches.push({ start: m.index!, end: m.index! + m[0].length, tex: m[1], display: false })
      }
    }
    // inline $...$（要求内容非空、不跨行、前后无 \ 和 $）
    for (const m of original.matchAll(INLINE_RE)) {
      const prefix = m[1] || ''
      const start = m.index! + prefix.length
      const end = m.index! + m[0].length
      if (!overlaps(matches, start, end)) {
        matches.push({ start, end, tex: m[2], display: false })
      }
    }

    if (matches.length === 0) continue
    matches.sort((a, b) => a.start - b.start)

    for (const mt of matches) {
      if (mt.start > cursor) pieces.push(original.slice(cursor, mt.start))
      pieces.push({ tex: mt.tex, display: mt.display })
      cursor = mt.end
    }
    if (cursor < original.length) pieces.push(original.slice(cursor))

    // 替换成一个 <span> 片段
    const frag = document.createDocumentFragment()
    for (const p of pieces) {
      if (typeof p === 'string') {
        frag.appendChild(document.createTextNode(p))
      } else {
        const span = document.createElement(p.display ? 'div' : 'span')
        span.className = p.display ? 'math-block' : 'math-inline'
        try {
          span.innerHTML = katex.renderToString(p.tex, {
            displayMode: p.display,
            throwOnError: false,
            strict: 'ignore',
            output: 'html',
          })
        } catch (e) {
          span.textContent = p.display ? `$$${p.tex}$$` : `$${p.tex}$`
        }
        frag.appendChild(span)
      }
    }
    textNode.parentNode?.replaceChild(frag, textNode)
  }
}

function overlaps(
  matches: Array<{ start: number; end: number }>,
  s: number,
  e: number,
): boolean {
  return matches.some((m) => !(e <= m.start || s >= m.end))
}

export default {
  extends: DefaultTheme,
  enhanceApp({ app, router }) {
    if (typeof window === 'undefined') return
    // 每次路由切换后渲染一次数学公式
    const run = () => {
      nextTick(() => {
        const doc = document.querySelector('.vp-doc') as HTMLElement | null
        if (doc) renderMath(doc).catch(() => {})
      })
    }
    if (router) {
      router.onAfterRouteChanged = run
    }
    // 首次挂载
    setTimeout(run, 0)
  },
} satisfies Theme
