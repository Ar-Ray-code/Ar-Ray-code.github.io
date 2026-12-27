#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs"
import { dirname, extname, relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(SCRIPT_DIR, "../../../..")
const CONTENT_DIR = resolve(REPO_ROOT, "src/content")

const ALLOWED_CALLOUTS = new Set([
  "note",
  "tip",
  "warning",
  "caution",
  "important",
])

const RISKY_IMAGE_HOSTS = [
  {
    pattern: /https?:\/\/forms\.genai-expo\.com\/api\/images\//i,
    reason:
      "外部フォーム API の画像 URL（private / no-store の可能性）が直リンクされています",
  },
]

const EMOJI_RE = /\p{Extended_Pictographic}/u

function collectMarkdownFiles(dir) {
  const results = []
  if (!existsSync(dir)) return results
  for (const entry of readdirSync(dir)) {
    if (entry.startsWith("_")) continue
    const full = resolve(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) {
      results.push(...collectMarkdownFiles(full))
    } else if (extname(entry) === ".md") {
      results.push(full)
    }
  }
  return results.sort()
}

function parseFrontmatter(source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)
  if (!match) {
    return {
      fields: null,
      body: source,
      bodyStartLine: 1,
    }
  }
  const raw = match[1]
  const fields = {}
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/)
    if (m) {
      fields[m[1]] = m[2].trim().replace(/^["']|["']$/g, "")
    }
  }
  const bodyStartLine = match[0].split(/\r?\n/).length
  return {
    fields,
    body: source.slice(match[0].length),
    bodyStartLine,
  }
}

function getCollection(filePath) {
  const rel = relative(CONTENT_DIR, filePath)
  const parts = rel.split(/[\\/]/)
  return parts.length > 1 ? parts[0] : null
}

function stripInlineCode(text) {
  return text.replace(/`+[^`]*`+/g, (m) => " ".repeat(m.length))
}

function stripUrlsAndDestinations(text) {
  // Strip markdown link/image destinations while keeping link text inspectable
  let out = text.replace(/\]\(([^)\s]+(?:\s+"[^"]*")?)\)/g, "]()" )
  // Strip bare URLs
  out = out.replace(/https?:\/\/[^\s)<>]+/g, "")
  return out
}

function resolveInternalContentExists(href) {
  const clean = href.split(/[?#]/)[0].replace(/\/+$/, "")
  const newsMatch = clean.match(/^\/news\/([^/]+)$/)
  if (newsMatch) {
    return existsSync(resolve(CONTENT_DIR, "news", `${newsMatch[1]}.md`))
  }
  const projMatch = clean.match(/^\/projects\/([^/]+)$/)
  if (projMatch) {
    return existsSync(resolve(CONTENT_DIR, "projects", `${projMatch[1]}.md`))
  }
  return true
}

async function tryLoadSatteri() {
  try {
    return await import("satteri")
  } catch {
    return null
  }
}

function auditFile(filePath, satteri) {
  const issues = []
  const rel = relative(REPO_ROOT, filePath)
  const source = readFileSync(filePath, "utf8")
  const collection = getCollection(filePath)
  const fileName = filePath.split(/[\\/]/).pop() ?? ""

  const add = (severity, line, rule, message) => {
    issues.push({ file: rel, severity, line, rule, message })
  }

  const { fields, body, bodyStartLine } = parseFrontmatter(source)
  if (!fields) {
    add("error", 1, "frontmatter", "YAML frontmatter が見つかりません")
  } else {
    if (collection === "news") {
      if (!fields.title) {
        add("error", 1, "frontmatter", "news には title が必須です")
      }
      if (!fields.date || !/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) {
        add(
          "error",
          1,
          "frontmatter",
          "news には YYYY-MM-DD 形式の date が必須です",
        )
      }
      if (!/^\d{8}_\d{3}\.md$/.test(fileName)) {
        add(
          "warning",
          1,
          "filename",
          `news のファイル名規則（YYYYMMDD_NNN.md）と異なります: ${fileName}`,
        )
      }
    } else if (collection === "projects") {
      for (const req of ["title", "description", "date"]) {
        if (!fields[req]) {
          add("error", 1, "frontmatter", `projects には ${req} が必須です`)
        }
      }
    } else if (collection === "topics") {
      for (const req of ["title", "description", "image", "link"]) {
        if (!fields[req]) {
          add("error", 1, "frontmatter", `topics には ${req} が必須です`)
        }
      }
    }

    if (fields.image && /^\.\.?\//.test(fields.image)) {
      const imgPath = resolve(dirname(filePath), fields.image)
      if (!existsSync(imgPath)) {
        add(
          "error",
          1,
          "broken-image",
          `frontmatter の画像ファイルが見つかりません: ${fields.image}`,
        )
      }
    }

    if (fields.link && fields.link.startsWith("/")) {
      if (!resolveInternalContentExists(fields.link)) {
        add(
          "error",
          1,
          "broken-link",
          `frontmatter の内部リンク先が存在しません: ${fields.link}`,
        )
      }
    }
  }

  const lines = body.split(/\r?\n/)
  let inFence = false
  let fenceChar = ""
  let fenceLen = 0
  let inMathBlock = false
  let paragraphDollars = []

  const flushParagraphDollars = () => {
    if (paragraphDollars.length >= 2) {
      add(
        "warning",
        paragraphDollars[0],
        "satteri-math",
        `同一段落内に未エスケープの "$" が ${paragraphDollars.length} 個あります（Sätteri の math: true で数式誤解釈されるおそれがあります。価格・変数等は \\$ またはインラインコードにしてください）`,
      )
    }
    paragraphDollars = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineNo = bodyStartLine + i

    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/)
    if (fenceMatch) {
      flushParagraphDollars()
      const marker = fenceMatch[1]
      if (!inFence) {
        inFence = true
        fenceChar = marker[0]
        fenceLen = marker.length
      } else if (marker[0] === fenceChar && marker.length >= fenceLen) {
        inFence = false
      }
      continue
    }
    if (inFence) continue

    if (/^\s*\$\$\s*$/.test(line)) {
      flushParagraphDollars()
      inMathBlock = !inMathBlock
      continue
    }
    if (inMathBlock) continue

    if (line.trim() === "") {
      flushParagraphDollars()
      continue
    }

    // Container directive check (:::name)
    const containerMatch = line.match(/^\s*:::\s*([A-Za-z0-9_-]+)/)
    if (containerMatch) {
      flushParagraphDollars()
      const name = containerMatch[1]
      if (!ALLOWED_CALLOUTS.has(name)) {
        add(
          "warning",
          lineNo,
          "satteri-directive",
          `未対応の containerDirective ":::${name}" です（対応: ${[...ALLOWED_CALLOUTS].join(", ")}）`,
        )
      }
      continue
    }
    if (/^\s*:::\s*$/.test(line)) {
      flushParagraphDollars()
      continue
    }

    // H1 heading check in body
    if (/^#\s+/.test(line)) {
      add(
        "warning",
        lineNo,
        "heading-level",
        "本文内で H1（# ）が使われています。記事タイトルはテンプレート側で <h1> 出力されるため、本文は ## から始めてください",
      )
    }

    // Image & link checks
    for (const m of line.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) {
      const target = m[2].trim().split(/\s+/)[0]
      if (/^\.\.?\//.test(target)) {
        const imgPath = resolve(dirname(filePath), target)
        if (!existsSync(imgPath)) {
          add(
            "error",
            lineNo,
            "broken-image",
            `相対パスの画像が見つかりません: ${target}`,
          )
        }
      }
      for (const risky of RISKY_IMAGE_HOSTS) {
        if (risky.pattern.test(target)) {
          add("warning", lineNo, "risky-image-url", `${risky.reason}: ${target}`)
        }
      }
    }

    for (const m of line.matchAll(/(?<!!)\[([^\]]*)\]\(([^)]*)\)/g)) {
      const target = m[2].trim().split(/\s+/)[0]
      if (!target) {
        add("error", lineNo, "empty-link", "リンク先 URL が空です")
      } else if (target.startsWith("/")) {
        if (!resolveInternalContentExists(target)) {
          add(
            "error",
            lineNo,
            "broken-link",
            `内部リンク先の記事が見つかりません: ${target}`,
          )
        }
      }
    }

    // Text-based checks (outside inline code and URL destinations)
    const prose = stripUrlsAndDestinations(stripInlineCode(line))

    // Unescaped :alnum (Sätteri textDirective pitfall, e.g., 12:30 -> 12)
    for (const m of prose.matchAll(/(?<![:\\]):([A-Za-z0-9][A-Za-z0-9_-]*)/g)) {
      add(
        "error",
        lineNo,
        "satteri-text-directive",
        `未エスケープの ":${m[1]}" があります（Sätteri の directive: true で textDirective として消えるため "\\:${m[1]}" のようにエスケープしてください）`,
      )
    }

    // Unescaped single $ check
    const noBlockMath = prose.replace(/\$\$[\s\S]*?\$\$/g, "")
    const dollarMatches = noBlockMath.match(/(?<!\\)\$/g)
    if (dollarMatches) {
      for (let k = 0; k < dollarMatches.length; k++) {
        paragraphDollars.push(lineNo)
      }
    }

    // Emoji check (common leftover when adapting X/SNS posts)
    if (EMOJI_RE.test(prose)) {
      const emoji = prose.match(EMOJI_RE)?.[0]
      add(
        "warning",
        lineNo,
        "editorial-emoji",
        `本文に絵文字（${emoji}）が含まれています。サイト記事のトーンに合わせて削除を検討してください`,
      )
    }
  }
  flushParagraphDollars()

  // Optional live Sätteri AST verification when node_modules/satteri is installed
  if (satteri) {
    const { markdownToHtml, defineMdastPlugin } = satteri
    const astDirectiveFindings = []
    const detector = defineMdastPlugin({
      name: "audit-directive-detector",
      textDirective(node) {
        astDirectiveFindings.push(`textDirective ":${node.name}"`)
      },
      leafDirective(node) {
        astDirectiveFindings.push(`leafDirective "::${node.name}"`)
      },
      containerDirective(node) {
        if (!ALLOWED_CALLOUTS.has(node.name)) {
          astDirectiveFindings.push(`unknown containerDirective ":::${node.name}"`)
        }
      },
    })
    markdownToHtml(source, {
      features: { directive: true, math: true },
      mdastPlugins: [detector],
    })
    for (const finding of astDirectiveFindings) {
      const alreadyReported = issues.some(
        (it) =>
          it.rule === "satteri-text-directive" ||
          it.rule === "satteri-directive",
      )
      if (!alreadyReported) {
        add(
          "error",
          1,
          "satteri-ast-directive",
          `Sätteri 実パースで未処理ディレクティブを検出しました: ${finding}`,
        )
      }
    }
  }

  return issues
}

async function main() {
  const args = process.argv.slice(2)
  const files =
    args.length > 0
      ? args.map((p) => resolve(process.cwd(), p))
      : collectMarkdownFiles(CONTENT_DIR)

  if (files.length === 0) {
    console.log("監査対象の Markdown ファイルが見つかりませんでした。")
    process.exit(0)
  }

  const satteri = await tryLoadSatteri()
  let errorCount = 0
  let warningCount = 0

  for (const file of files) {
    if (!existsSync(file)) {
      console.error(`[error] ファイルが見つかりません: ${file}`)
      errorCount++
      continue
    }
    const issues = auditFile(file, satteri)
    for (const issue of issues) {
      const tag = issue.severity === "error" ? "ERROR" : "WARN "
      console.log(
        `[${tag}] ${issue.file}:${issue.line} (${issue.rule}) ${issue.message}`,
      )
      if (issue.severity === "error") errorCount++
      else warningCount++
    }
  }

  const mode = satteri ? "static + satteri AST" : "static only"
  console.log(
    `\nAudit finished (${files.length} files, ${mode}): ${errorCount} error(s), ${warningCount} warning(s).`,
  )
  process.exit(errorCount > 0 ? 1 : 0)
}

main()
