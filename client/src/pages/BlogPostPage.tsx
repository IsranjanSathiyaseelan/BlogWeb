import { Link, useParams } from "react-router-dom";
import { isAxiosError } from "axios";
import { getPostBySlug as fetchPost } from "../api/posts";
import type { BlogPost } from "../types/blog";
import { formatPostDate } from "../utils/posts";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useBlog } from "../context/blog/blogStore";
import Button from "../components/common/button/Button";
import BlogCover from "../components/blog/blogcover/BlogCover";
import BlogCard from "../components/blog/blogcard/BlogCard";
import { getRecommendedPosts } from "../utils/recommendations";
import "./pages.css";
import "./BlogPostPage.css";

type ContentBlock =
  | { type: "paragraph"; text: string; id: string }
  | { type: "heading"; level: 1 | 2 | 3; text: string; id: string }
  | { type: "list"; ordered: boolean; items: string[]; id: string }
  | { type: "quote"; text: string; id: string }
  | { type: "code"; code: string; language?: string; id: string };

const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const renderInlineContent = (text: string) => {
  const parts: ReactNode[] = [];
  const inlineCodePattern = /`([^`]+)`/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = inlineCodePattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    parts.push(
      <code
        key={`${match.index}-${match[1]}`}
        className="blog-post-inline-code"
      >
        {match[1]}
      </code>,
    );
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : text;
};

const buildContentBlocks = (content: string[]): ContentBlock[] => {
  const blocks: ContentBlock[] = [];
  const headingIds = new Set<string>();
  const listPattern = /^(-|\*|\d+\.)\s+(.*)$/;
  const lines = content.join("\n").split(/\r?\n/);
  let fence: { code: string[]; language?: string } | undefined;
  let previous: ContentBlock | undefined;

  for (const line of lines) {
    const text = line.trim();
    const id = `block-${blocks.length}`;
    if (fence) {
      if (text === "```") {
        blocks.push({ type: "code", code: fence.code.join("\n"), language: fence.language, id });
        fence = undefined;
      } else {
        fence.code.push(line);
      }
      continue;
    }

    if (text.startsWith("```")) {
      previous = undefined;
      fence = { code: [], language: text.slice(3).trim() || undefined };
      continue;
    }
    if (!text) {
      previous = undefined;
      continue;
    }

    const heading = text.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      const base = slugify(heading[2]) || "section";
      let anchor = base;
      for (let suffix = 2; headingIds.has(anchor); suffix++) anchor = `${base}-${suffix}`;
      headingIds.add(anchor);
      blocks.push({
        type: "heading",
        level: heading[1].length as 1 | 2 | 3,
        text: heading[2],
        id: anchor,
      });
      previous = undefined;
      continue;
    }

    const list = text.match(listPattern);
    if (list) {
      const ordered = list[1].endsWith(".");
      if (previous?.type === "list" && previous.ordered === ordered) {
        previous.items.push(list[2]);
      } else {
        blocks.push({ type: "list", ordered, items: [list[2]], id });
      }
    } else if (text.startsWith(">")) {
      const quote = text.slice(1).trimStart();
      if (previous?.type === "quote") previous.text += ` ${quote}`;
      else blocks.push({ type: "quote", text: quote, id });
    } else {
      blocks.push({ type: "paragraph", text, id });
    }
    previous = blocks.at(-1);
  }

  if (fence) {
    blocks.push({ type: "code", code: fence.code.join("\n"), language: fence.language, id: `block-${blocks.length}` });
  }
  return blocks;
};

type PostRequest = { status: "loading" | "missing" | "error" } |
  { status: "ready"; post: BlogPost };

const BlogPostPage = () => {
  const { slug = "" } = useParams();
  return <ArticleReader key={slug} slug={slug} />;
};

function ArticleReader({ slug }: { slug: string }) {
  const { getPostBySlug, posts } = useBlog();
  const cached = getPostBySlug(slug);
  const [request, setRequest] = useState<PostRequest>({ status: "loading" });
  const [retry, setRetry] = useState(0);
  const post = cached ?? (request.status === "ready" ? request.post : undefined);
  const hasCachedPost = Boolean(cached);

  useEffect(() => {
    if (hasCachedPost) return;
    const controller = new AbortController();
    fetchPost(slug, controller.signal).then(
      (article) => {
        if (!controller.signal.aborted) setRequest({ status: "ready", post: article });
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setRequest({ status: isAxiosError(error) && error.response?.status === 404 ? "missing" : "error" });
        }
      },
    );
    return () => controller.abort();
  }, [slug, hasCachedPost, retry]);

  const [readingProgress, setReadingProgress] = useState(0);
  const [copyStatus, setCopyStatus] = useState<{ id: string; copied: boolean } | null>(null);
  const formattedPublishedDate = post ? formatPostDate(post.publishedAt, "long") : "";
  const contentBlocks = useMemo(
    () => (post ? buildContentBlocks(post.content) : []),
    [post],
  );
  const leadParagraphIndex = useMemo(
    () => contentBlocks.findIndex((block) => block.type === "paragraph"),
    [contentBlocks],
  );

  // Compute recommendations via TF-IDF & cosine similarity
  const recommendedPosts = useMemo(() => {
    if (!post || !posts.length) return [];
    return getRecommendedPosts(post, posts, 3);
  }, [post, posts]);

  useEffect(() => {
    const anchor = window.location.hash.slice(1);
    if (post && anchor) document.getElementById(anchor)?.scrollIntoView();
  }, [post]);

  useEffect(() => {
    const updateProgress = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop;
      const scrollHeight =
        document.documentElement.scrollHeight - window.innerHeight;

      setReadingProgress(
        scrollHeight > 0
          ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100))
          : 0,
      );
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, []);

  useEffect(() => {
    if (!copyStatus) return;
    const timeout = window.setTimeout(() => setCopyStatus(null), 2200);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  const handleCopyCode = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyStatus({ id, copied: true });
    } catch {
      setCopyStatus({ id, copied: false });
    }
  };

  if (!post) {
    return (
      <div className="page">
        <section className="content-panel">
          <h1>{request.status === "loading" ? "Loading article…" :
            request.status === "missing" ? "Article not found" : "Article unavailable"}</h1>
          {request.status === "error" && (
            <>
              <p>The article could not be loaded.</p>
              <Button variant="secondary" onClick={() => {
                setRequest({ status: "loading" });
                setRetry((current) => current + 1);
              }}>Retry</Button>
            </>
          )}
          <p><Link to="/all-blogs" className="text-link">Browse the archive</Link></p>
        </section>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="blog-post-progress" aria-hidden="true">
        <span style={{ width: `${readingProgress}%` }} />
      </div>

      <div className="blog-post-shell">
        <header className="blog-post-hero">
          <div className="blog-post-breadcrumbs">
            <Link to="/all-blogs" className="blog-post-home-link">
              ← Article archive
            </Link>
          </div>

          <div className="blog-post-meta-row">
            <span className="blog-post-badge">{post.category}</span>
            {post.isDummy && (
              <span className="blog-post-badge blog-post-badge--dummy">
                Demo Story
              </span>
            )}
            <span className="blog-post-badge">{post.readMinutes} min read</span>
            {formattedPublishedDate && (
              <time className="blog-post-badge" dateTime={post.publishedAt}>{formattedPublishedDate}</time>
            )}
          </div>

          <h1 className="blog-post-title">{post.title}</h1>
          <p className="blog-post-dek">By {post.author}</p>
        </header>

        {/* Automatic Blog Cover */}
        <div className="blog-post-cover-wrapper">
          <BlogCover
            variant="hero"
            title={post.title}
            category={post.category}
            postId={post.id}
            className="blog-post-cover"
          />
        </div>

        <div className="blog-post-layout">
          <div className="blog-post-layout-spacer" aria-hidden="true" />

          <article className="blog-post-article">
            <div className="blog-post-article-body">
              {contentBlocks.map((block) => {
                if (block.type === "heading") {
                  const HeadingTag = (["h2", "h3", "h4"] as const)[block.level - 1];

                  return (
                    <div
                      key={`heading-${block.id}`}
                      className={`blog-post-heading-wrap blog-post-heading-wrap--${block.level}`}
                    >
                      <HeadingTag
                        id={block.id}
                        className={`blog-post-heading blog-post-heading--${block.level}`}
                      >
                        <span className="blog-post-heading-text">
                          {renderInlineContent(block.text)}
                        </span>
                        <a
                          className="blog-post-anchor"
                          href={`#${block.id}`}
                          aria-label={`Link to ${block.text}`}
                        >
                          #
                        </a>
                      </HeadingTag>
                    </div>
                  );
                }

                if (block.type === "quote") {
                  return (
                    <blockquote key={block.id} className="blog-post-quote">
                      <p>{renderInlineContent(block.text)}</p>
                    </blockquote>
                  );
                }

                if (block.type === "list") {
                  const ListTag = block.ordered ? "ol" : "ul";

                  return (
                    <ListTag key={block.id} className="blog-post-list">
                      {block.items.map((item, index) => (
                        <li key={`${block.id}-${index}`}>
                          {renderInlineContent(item)}
                        </li>
                      ))}
                    </ListTag>
                  );
                }

                if (block.type === "code") {
                  return (
                    <section key={block.id} className="blog-post-code-block">
                      <div className="blog-post-code-toolbar">
                        <div className="blog-post-code-file">
                          <span className="blog-post-code-dot" />
                          <span className="blog-post-code-dot" />
                          <span className="blog-post-code-dot" />
                          <span className="blog-post-code-language">
                            {block.language ? block.language : "Code"}
                          </span>
                        </div>
                        <Button
                          variant="secondary"
                          className="blog-post-copy-button"
                          aria-live="polite"
                          onClick={() => handleCopyCode(block.id, block.code)}
                        >
                          {copyStatus?.id === block.id ? (copyStatus.copied ? "Copied" : "Copy failed") : "Copy"}
                        </Button>
                      </div>
                      <pre className="blog-post-pre">
                        <code>{block.code}</code>
                      </pre>
                    </section>
                  );
                }

                return (
                  <p
                    key={block.id}
                    className={
                      block.id === contentBlocks[leadParagraphIndex]?.id
                        ? "blog-post-paragraph blog-post-paragraph--lead"
                        : "blog-post-paragraph"
                    }
                  >
                    {renderInlineContent(block.text)}
                  </p>
                );
              })}
            </div>
          </article>
        </div>

        {/* ML Recommendations Section */}
        {recommendedPosts.length > 0 && (
          <section className="blog-post-recommendations">
            <div className="recommendations-header">
              <h2 className="recommendations-title">Related articles</h2>
            </div>

            <div className="recommendations-grid">
              {recommendedPosts.map((recPost) => (
                <BlogCard
                  key={recPost.slug}
                  title={recPost.title}
                  description={recPost.excerpt}
                  category={recPost.category}
                  publishedAt={recPost.publishedAt}
                  readMinutes={recPost.readMinutes}
                  layout="vertical"
                  link={`/blog/${encodeURIComponent(recPost.slug)}`}
                  postId={recPost.id}
                  isDummy={recPost.isDummy}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default BlogPostPage;
