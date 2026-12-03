import { Request, Response } from "express";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../config/prisma";

// ----------------------
// Slug helpers
// ----------------------
const createSlug = (title: string) =>
  title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const isText = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isReadTime = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0 && value <= 2147483647;

const validId = (id: number) => Number.isSafeInteger(id) && id > 0 && id <= 2147483647;

const isMissingPost = (error: unknown) =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025";

// ----------------------
// Format response
// ----------------------
type PostWithAuthor = {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  authorId: number;
  author: { name: string; email?: string } | null;
  publishedAt: Date;
  readMinutes: number;
  category: string;
  featured: boolean;
};

const formatPost = (post: PostWithAuthor, includeEmail = false) => ({
  id: post.id,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  content: post.content,
  author: post.author?.name ?? `Author ${post.authorId}`,
  ...(includeEmail && { authorEmail: post.author?.email ?? "" }),
  authorId: post.authorId,
  publishedAt: post.publishedAt.toISOString().split("T")[0],
  readMinutes: post.readMinutes,
  category: post.category,
  featured: post.featured,
});

const postWithAuthorInclude = { author: { select: { name: true } } };
const adminPostInclude = { author: { select: { name: true, email: true } } };

// ----------------------
// Get all posts
// ----------------------
const listPosts = async (req: Request, res: Response, includeEmail: boolean) => {
  const limit = Number(req.query.limit ?? 10);
  const offset = Number(req.query.offset ?? 0);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 ||
      !Number.isSafeInteger(offset) || offset < 0 || offset > 2147483647) {
    return res.status(400).json({ error: "Invalid pagination" });
  }

  const posts = await prisma.blogPost.findMany({
    include: includeEmail ? adminPostInclude : postWithAuthorInclude,
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }],
    take: limit,
    skip: offset,
  });

  res.json(posts.map((post) => formatPost(post, includeEmail)));
};

// ----------------------
// Get current user's posts
// ----------------------
export const getAllPosts = (req: Request, res: Response) => listPosts(req, res, false);
export const getAdminPosts = (req: Request, res: Response) => listPosts(req, res, true);

export const getUserPosts = async (req: Request, res: Response) => {
  const session = req.session;

  if (session?.kind !== "user") {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const posts = await prisma.blogPost.findMany({
    where: { authorId: session.id },
    include: postWithAuthorInclude,
    orderBy: { publishedAt: "desc" },
  });

  res.json(posts.map((post) => formatPost(post)));
};

// ----------------------
// Get post by slug
// ----------------------
export const getPostBySlug = async (req: Request, res: Response) => {
  const slug = String(req.params.slug);

  const post = await prisma.blogPost.findUnique({
    where: { slug },
    include: postWithAuthorInclude,
  });

  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  res.json(formatPost(post));
};

// ----------------------
// Create post
// ----------------------
export const createPost = async (req: Request, res: Response) => {
  const session = req.session;

  if (session?.kind !== "user") {
    return res.status(401).json({ error: "Unauthorized" });
  }

  const { title, excerpt, content, readMinutes, category, featured = false } = req.body ?? {};

  if (!isText(title) || !isText(excerpt) || !isText(content) ||
      !isReadTime(readMinutes) || !isText(category) || typeof featured !== "boolean") {
    return res.status(400).json({ error: "Invalid fields" });
  }

  const baseSlug = createSlug(title) || "post";
  for (let suffix = baseSlug === "my" ? 1 : 0; ; suffix++) {
    const slug = suffix === 0 ? baseSlug : `${baseSlug}-${suffix}`;
    try {
      const post = await prisma.blogPost.create({
        data: {
          slug,
          title: title.trim(),
          excerpt: excerpt.trim(),
          content,
          imageUrl: "",
          authorId: session.id,
          readMinutes,
          category: category.trim(),
          featured,
        },
        include: postWithAuthorInclude,
      });
      return res.status(201).json(formatPost(post));
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== "P2002") {
        throw error;
      }
    }
  }
};

// ----------------------
// Update post
// ----------------------
export const updatePost = async (req: Request, res: Response) => {
  try {
    const session = req.session;
    const id = Number(req.params.id);

    if (!session) return res.status(401).json({ error: "Unauthorized" });
    if (!validId(id))
      return res.status(400).json({ error: "Invalid id" });

    const existingPost = await prisma.blogPost.findUnique({ where: { id } });

    if (!existingPost) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (session.kind !== "user" || existingPost.authorId !== session.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const { title, excerpt, content, readMinutes, category, featured } = req.body ?? {};
    if ([title, excerpt, content, category].some((field) => field !== undefined && !isText(field)) ||
        (readMinutes !== undefined && !isReadTime(readMinutes)) ||
        (featured !== undefined && typeof featured !== "boolean")) {
      return res.status(400).json({ error: "Invalid fields" });
    }

    const post = await prisma.blogPost.update({
      where: { id },
      data: {
        title: title?.trim(),
        excerpt: excerpt?.trim(),
        content,
        readMinutes,
        category: category?.trim(),
        featured,
      },
      include: postWithAuthorInclude,
    });

    res.json(formatPost(post));
  } catch (error) {
    if (isMissingPost(error)) return res.status(404).json({ error: "Post not found" });
    throw error;
  }
};

// ----------------------
// Delete post
// ----------------------
export const deletePost = async (req: Request, res: Response) => {
  try {
    const session = req.session;
    const id = Number(req.params.id);

    if (!session) return res.status(401).json({ error: "Unauthorized" });
    if (!validId(id))
      return res.status(400).json({ error: "Invalid id" });

    const existingPost = await prisma.blogPost.findUnique({ where: { id } });

    if (!existingPost) {
      return res.status(404).json({ error: "Post not found" });
    }

    if (session.kind === "user" && existingPost.authorId !== session.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    await prisma.blogPost.delete({ where: { id } });

    res.status(204).send();
  } catch (error) {
    if (isMissingPost(error)) return res.status(404).json({ error: "Post not found" });
    throw error;
  }
};
