import { glob } from "astro/loaders"
import { defineCollection } from "astro:content"
import { z } from "astro/zod"

const projects = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/projects",
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      date: z.coerce.date(),
      order: z.number().optional(),
      tags: z.array(z.string()).optional(),
      image: image().optional(),
      draft: z.boolean().optional(),
    }),
})

const topics = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/topics",
  }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      description: z.string(),
      image: image(),
      link: z.string(),
      order: z.number().default(100),
    }),
})

const news = defineCollection({
  loader: glob({
    pattern: "**/[^_]*.md",
    base: "./src/content/news",
  }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    category: z
      .union([z.string(), z.array(z.string())])
      .optional()
      .transform((v) => (v === undefined ? [] : Array.isArray(v) ? v : [v])),
    link: z.string().optional(),
  }),
})

const profile = defineCollection({
  loader: glob({
    pattern: "[^_]*.md",
    base: "./src/content/profile",
  }),
  schema: z.object({
    title: z.string().default("プロフィール"),
    description: z.string().optional(),
  }),
})

export const collections = { projects, topics, news, profile }
