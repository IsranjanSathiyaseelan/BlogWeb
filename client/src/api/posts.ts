import type { BlogPost, CreateBlogPostInput, UpdateBlogPostInput } from "../types/blog";
import api from "./axios";
import { ENDPOINTS } from "./endpoints";

type ApiPost = Pick<BlogPost, "id" | "slug" | "title" | "excerpt" | "featured" | "category"> & {
  content: string | string[];
  imageUrl?: string;
  image_url?: string;
  author?: string | { name?: string; email?: string };
  author_name?: string;
  authorId?: number;
  author_id?: number;
  authorEmail?: string;
  author_email?: string;
  publishedAt?: string;
  published_at?: string;
  readMinutes?: number;
  read_minutes?: number;
};

const normalizePost = (post: ApiPost): BlogPost => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  content: typeof post.content === "string" ? post.content.split(/\r?\n/) : post.content,
  imageUrl: post.imageUrl ?? post.image_url ?? "",
  author: typeof post.author === "string"
    ? post.author
    : post.author?.name ?? post.author_name ?? `Author ${post.author_id ?? post.authorId}`,
  authorEmail: post.authorEmail ?? post.author_email ??
    (typeof post.author === "object" ? post.author?.email : undefined),
  authorId: post.authorId ?? post.author_id,
  publishedAt: post.publishedAt ?? post.published_at ?? "",
  readMinutes: post.readMinutes ?? post.read_minutes ?? 1,
  category: post.category,
  featured: post.featured,
});

const getPostPages = async (
  endpoint: string,
  signal?: AbortSignal,
): Promise<BlogPost[]> => {
  const limit = 100;
  const posts = new Map<number, BlogPost>();
  for (let offset = 0; ; offset += limit) {
    const { data } = await api.get<ApiPost[]>(endpoint, {
      params: { limit, offset },
      signal,
    });
    data.forEach((post) => posts.set(post.id, normalizePost(post)));
    if (data.length < limit) return [...posts.values()];
  }
};

export const getPosts = (signal?: AbortSignal) =>
  getPostPages(ENDPOINTS.posts.list, signal);

export const getAdminPosts = (signal?: AbortSignal) =>
  getPostPages("/admin/posts", signal);

export const deleteAdminPost = async (id: number) => {
  await api.delete("/admin" + ENDPOINTS.posts.detailById(id));
};

export const getPostBySlug = async (slug: string, signal?: AbortSignal): Promise<BlogPost> => {
  const endpoint = slug === "my"
    ? "/posts/by-slug/my"
    : ENDPOINTS.posts.detailBySlug(encodeURIComponent(slug));
  const { data } = await api.get<ApiPost>(endpoint, { signal });
  return normalizePost(data);
};

export const getMyPosts = async (): Promise<BlogPost[]> => {
  const { data } = await api.get<ApiPost[]>(ENDPOINTS.posts.me);
  return data.map(normalizePost);
};

export const createPost = async (payload: CreateBlogPostInput): Promise<BlogPost> => {
  const { data } = await api.post<ApiPost>(ENDPOINTS.posts.list, {
    ...payload,
    content: payload.content.join("\n"),
  });
  return normalizePost(data);
};

export const updatePost = async (
  id: number,
  payload: UpdateBlogPostInput,
): Promise<BlogPost> => {
  const { data } = await api.put<ApiPost>(ENDPOINTS.posts.detailById(id), {
    ...payload,
    content: payload.content?.join("\n"),
  });
  return normalizePost(data);
};

export const deletePost = async (id: number): Promise<void> => {
  await api.delete(ENDPOINTS.posts.detailById(id));
};
