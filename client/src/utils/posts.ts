import type { BlogPost } from "../types/blog";

export function matchesPost(post: BlogPost, search: string, category: string) {
  if (category && post.category.trim().toLowerCase() !== category.toLowerCase()) return false;

  const query = search.trim().toLowerCase();
  const text = [post.title, post.excerpt, post.author, post.category, ...(post.keywords ?? [])]
    .join(" ")
    .toLowerCase();
  return query.split(/\s+/).every((word) => text.includes(word));
}

export function formatPostDate(value: string | Date, month: "short" | "long" = "short") {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-US", {
    month,
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}
