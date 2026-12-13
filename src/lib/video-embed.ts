import { toHtml } from "hast-util-to-html"
import { h } from "hastscript"
import type { Html, Paragraph } from "mdast"
import { defineMdastPlugin } from "satteri"

const VIDEO_URL = /^https?:\/\/\S+\.(?:mp4|webm|mov|m4v|ogv)(?:[?#]\S*)?$/i

function extractVideoUrl(
  node: Paragraph,
): { url: string; alt?: string } | null {
  if (node.children.length !== 1) return null
  const child = node.children[0]

  if (child.type === "text") {
    const url = child.value.trim()
    return VIDEO_URL.test(url) ? { url } : null
  }

  if (child.type === "link") {
    if (
      child.children.length === 1 &&
      child.children[0].type === "text" &&
      child.children[0].value.trim() === child.url &&
      VIDEO_URL.test(child.url)
    ) {
      return { url: child.url }
    }
    return null
  }

  if (child.type === "image" && VIDEO_URL.test(child.url)) {
    return { url: child.url, alt: child.alt || undefined }
  }

  return null
}

export const videoEmbed = defineMdastPlugin({
  name: "video-embed",
  paragraph(node) {
    const video = extractVideoUrl(node)
    if (!video) return

    const value = toHtml(
      h("figure", [
        h("video", {
          controls: true,
          playsInline: true,
          preload: "metadata",
          src: video.url,
          ariaLabel: video.alt,
        }),
      ]),
    )
    return { type: "html", value } satisfies Html
  },
})
