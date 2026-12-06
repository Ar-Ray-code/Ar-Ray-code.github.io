import type { SvgComponent } from "astro/types"
import Email from "@/assets/icons/email.svg"
import GitHub from "@/assets/icons/github.svg"
import HatenaBlog from "@/assets/icons/hatenablog.svg"
import Note from "@/assets/icons/note.svg"
import RSS from "@/assets/icons/rss.svg"
import X from "@/assets/icons/x.svg"

export const SITE = {
  title: "Ar-Ray",
  copyright: "Ar-Ray",
  description: "Ar-Ray の作品とニュースを掲載しています。",
  locale: "ja-JP",
  dir: "ltr",
  defaultPageImage: "/static/opengraph-image.png",
  defaultPostImage: "/static/1200x630.png",
} as const

export const NAVIGATION = [
  { href: "/projects", label: "Projects" },
  { href: "/news", label: "News" },
  { href: "/about", label: "About" },
]

export const SOCIALS: { href: string; label: string; icon: SvgComponent }[] = [
  { href: "https://github.com/Ar-Ray-code", label: "GitHub", icon: GitHub },
  { href: "https://x.com/Ray255Ar", label: "X", icon: X },
  { href: "https://note.com/ar_ray", label: "note", icon: Note },
  {
    href: "https://ar-ray.hatenablog.com",
    label: "はてなブログ",
    icon: HatenaBlog,
  },
]
