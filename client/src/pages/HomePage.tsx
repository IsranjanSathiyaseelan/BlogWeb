import { Link, useSearchParams } from "react-router-dom";
import BlogCard from "../components/blog/blogcard/BlogCard";
import BlogCover from "../components/blog/blogcover/BlogCover";
import Button from "../components/common/button/Button";
import { useBlog } from "../context/blog/blogStore";
import { formatPostDate, matchesPost } from "../utils/posts";
import "./pages.css";
import "./HomePage.css";

const HomePage = () => {
  const { posts, categories, featuredPosts, feedStatus, reloadPosts } = useBlog();
  const [params, setParams] = useSearchParams();
  const search = params.get("q") ?? "";
  const category = params.get("topic") ?? "";
  const filtering = Boolean(search.trim() || category);
  const spotlight = filtering ? undefined : featuredPosts[0] ?? posts[0];
  const visiblePosts = posts.filter((post) =>
    post.slug !== spotlight?.slug && matchesPost(post, search, category),
  );

  const setFilter = (key: "q" | "topic", value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="page home-page">
      <header className="home-intro">
        <div>
          <p className="home-kicker">The BlogWeb journal</p>
          <h1>Ideas for people<br />who build.</h1>
        </div>
        <div className="home-intro__aside">
          <p>Practical guides and firsthand lessons on software, design, and the technology behind them.</p>
          <Link to="/all-blogs">Browse the archive <span aria-hidden="true">↗</span></Link>
        </div>
      </header>

      <section aria-label="Find articles" className="home-filters">
        <div className="home-search">
          <label htmlFor="home-search">Search articles</label>
          <div className="home-search__field">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <input id="home-search" type="search" placeholder="Title, topic, or author" value={search}
              onChange={(event) => setFilter("q", event.target.value)} />
          </div>
        </div>
        <div className="home-topic">
          <label htmlFor="home-topic">Topic</label>
          <select id="home-topic" value={category} onChange={(event) => setFilter("topic", event.target.value)}>
            <option value="">All topics</option>
            {category && !categories.includes(category) && <option value={category}>{category}</option>}
            {categories.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
          </select>
        </div>
      </section>

      {feedStatus === "error" && (
        <div className="home-feed-notice" role="status">
          <span>Published articles are temporarily unavailable.</span>
          <Button variant="secondary" onClick={reloadPosts}>Retry</Button>
        </div>
      )}

      {spotlight && (
        <section aria-labelledby="spotlight-title">
          <Link to={`/blog/${encodeURIComponent(spotlight.slug)}`} className="spotlight-card">
            <div className="spotlight-image" aria-hidden="true">
              <BlogCover variant="spotlight" title={spotlight.title} category={spotlight.category} postId={spotlight.id} />
            </div>
            <div className="spotlight-details">
              <p className="home-kicker">Featured article <span aria-hidden="true">/</span> {spotlight.category}</p>
              <h2 id="spotlight-title">{spotlight.title}</h2>
              <p className="spotlight-excerpt">{spotlight.excerpt}</p>
              <div className="spotlight-meta">
                <span>{spotlight.author}</span>
                <time dateTime={spotlight.publishedAt}>{formatPostDate(spotlight.publishedAt)}</time>
                <span>{spotlight.readMinutes} min read</span>
              </div>
              <span className="spotlight-action">Read article <span aria-hidden="true">→</span></span>
            </div>
          </Link>
        </section>
      )}

      <section aria-labelledby="feed-title" className="home-feed">
        <div className="feed-header">
          <h2 id="feed-title">{filtering ? "Search results" : "Latest articles"}</h2>
          <span role="status">{feedStatus === "loading" ? "Loading articles…" :
            `${visiblePosts.length} ${visiblePosts.length === 1 ? "article" : "articles"}`}</span>
        </div>
        {visiblePosts.length ? (
          <div className="card-grid">
            {visiblePosts.map((post) => (
              <BlogCard key={post.slug} title={post.title} description={post.excerpt} category={post.category}
                publishedAt={post.publishedAt} readMinutes={post.readMinutes} postId={post.id}
                link={`/blog/${encodeURIComponent(post.slug)}`} isDummy={post.isDummy} />
            ))}
          </div>
        ) : feedStatus !== "loading" && (
          <div className="home-empty-feed">
            <h3>{filtering ? "No matching articles" : "No articles yet"}</h3>
            {filtering && (
              <>
                <p>Try another search term or topic.</p>
                <Button variant="secondary" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>
                  Clear filters
                </Button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default HomePage;
