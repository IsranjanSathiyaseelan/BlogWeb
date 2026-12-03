import { Link, useSearchParams } from "react-router-dom";
import BlogCard from "../components/blog/blogcard/BlogCard";
import Button from "../components/common/button/Button";
import { useBlog } from "../context/blog/blogStore";
import { matchesPost } from "../utils/posts";
import "./pages.css";
import "./HomePage.css";
import "./AllBlogs.css";

const AllBlogs = () => {
  const { posts, feedStatus, reloadPosts } = useBlog();
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const visiblePosts = posts.filter((post) => matchesPost(post, query, ""));
  const setSearch = (search: string) => {
    setParams(search ? { q: search } : {}, { replace: true, preventScrollReset: true });
  };

  return (
    <div className="page allblogs-page">
      <header className="home-intro">
        <div>
          <p className="home-kicker">The BlogWeb journal</p>
          <h1>Article archive</h1>
        </div>
        <div className="home-intro__aside">
          <Link to="/">← Back to the journal</Link>
        </div>
      </header>

      <section aria-label="Find articles" className="home-filters">
        <div className="home-search">
          <label htmlFor="archive-search">Search articles</label>
          <div className="home-search__field">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <circle cx="10.5" cy="10.5" r="6.5" />
              <path d="m16 16 4.5 4.5" />
            </svg>
            <input id="archive-search" type="search" placeholder="Title, topic, or author"
              value={query} onChange={(event) => setSearch(event.target.value)} />
          </div>
        </div>
      </section>

      {feedStatus === "error" && (
        <div className="home-feed-notice" role="status">
          <span>Published articles are temporarily unavailable.</span>
          <Button variant="secondary" onClick={reloadPosts}>Retry</Button>
        </div>
      )}

      <section aria-labelledby="archive-results">
        <div className="feed-header">
          <h2 id="archive-results">{query.trim() ? "Search results" : "All articles"}</h2>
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
            <h3>{query.trim() ? "No matching articles" : "No articles yet"}</h3>
            {query.trim() && (
              <>
                <p>Try searching by title, topic, or author.</p>
                <Button variant="secondary" onClick={() => setSearch("")}>Clear search</Button>
              </>
            )}
          </div>
        )}
      </section>
    </div>
  );
};

export default AllBlogs;
