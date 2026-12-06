import { SITE } from "@/consts"
import { getCollection, type CollectionEntry } from "astro:content"
import { isSubpost } from "@/lib/utils"

export const pageTitle = (title: string) => `${title} | ${SITE.title}`

export async function getProjects(): Promise<CollectionEntry<"projects">[]> {
  const projects = await getCollection("projects", ({ data }) => !data.draft)
  return projects
    .filter((project) => !isSubpost(project.id))
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
}

export async function getSubposts(): Promise<
  Map<string, CollectionEntry<"projects">[]>
> {
  const projects = await getCollection(
    "projects",
    ({ id, data }) => !data.draft && id.split("/").length === 2,
  )
  projects.sort(
    (a, b) =>
      (a.data.order ?? Infinity) - (b.data.order ?? Infinity) ||
      a.data.date.getTime() - b.data.date.getTime(),
  )
  return Map.groupBy(projects, (project) => project.id.split("/")[0])
}

export async function getTags(): Promise<
  Map<string, CollectionEntry<"projects">[]>
> {
  const projects = await getProjects()
  const series = await getSubposts()
  const tags = new Map<string, CollectionEntry<"projects">[]>()
  for (const project of projects) {
    const chain = [project, ...(series.get(project.id) ?? [])]
    for (const tag of new Set(
      chain.flatMap((entry) => entry.data.tags ?? []),
    )) {
      const tagged = tags.get(tag)
      if (tagged) tagged.push(project)
      else tags.set(tag, [project])
    }
  }
  return new Map(
    [...tags].sort(
      ([a, projectsA], [b, projectsB]) =>
        projectsB.length - projectsA.length || a.localeCompare(b),
    ),
  )
}
