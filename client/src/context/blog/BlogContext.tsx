import { useCallback, useEffect, useState, type ReactNode } from "react";
import { BlogContext } from "./blogStore";
import type { BlogContextValue, BlogPost, CreateBlogPostInput, UpdateBlogPostInput } from "../../types/blog";
import * as postsApi from "../../api/posts";
import dummyStories from "../../data/dummy.js";

export const BlogProvider = ({ children }: { children: ReactNode }) => {
  const [publishedPosts, setPublishedPosts] = useState<BlogPost[]>([]);
  const [feedStatus, setFeedStatus] = useState<BlogContextValue["feedStatus"]>("loading");
  const [requestNumber, setRequestNumber] = useState(0);

  const reloadPosts = useCallback(() => {
    setFeedStatus("loading");
    setRequestNumber((current) => current + 1);
  }, []);

  useEffect(() => {
    const request = new AbortController();

    postsApi.getPosts(request.signal).then(
      (posts) => {
        if (request.signal.aborted) return;
        setPublishedPosts(posts);
        setFeedStatus("ready");
      },
      () => {
        if (!request.signal.aborted) setFeedStatus("error");
      },
    );

    return () => request.abort();
  }, [requestNumber]);

  const publishedSlugs = new Set(publishedPosts.map((post) => post.slug));
  const posts = [...publishedPosts, ...dummyStories.filter((post) => !publishedSlugs.has(post.slug))]
    .sort((first, second) => second.publishedAt.localeCompare(first.publishedAt));
  const featuredPosts = posts.filter((post) => post.featured);
  const categories = [...new Map(posts.map((post) =>
    [post.category.trim().toLowerCase(), post.category.trim()],
  )).values()].filter(Boolean).sort((a, b) => a.localeCompare(b));

  const createPost = async (post: CreateBlogPostInput) => {
    const created = await postsApi.createPost(post);
    setPublishedPosts((current) => [created, ...current.filter((item) => item.id !== created.id)]);
    reloadPosts();
    return created;
  };

  const updatePost = async (id: number, updates: UpdateBlogPostInput) => {
    const updated = await postsApi.updatePost(id, updates);
    setPublishedPosts((current) => current.map((post) => (post.id === id ? updated : post)));
    reloadPosts();
    return updated;
  };

  const deletePost = async (id: number) => {
    await postsApi.deletePost(id);
    setPublishedPosts((current) => current.filter((post) => post.id !== id));
    reloadPosts();
  };

  return (
    <BlogContext.Provider value={{
      posts,
      featuredPosts,
      feedStatus,
      reloadPosts,
      categories,
      getPostBySlug: (slug) => posts.find((post) => post.slug === slug),
      createPost,
      updatePost,
      deletePost,
    }}>
      {children}
    </BlogContext.Provider>
  );
};
