import { useEffect, useState, useCallback } from "react";

const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(
  /\/+$/,
  ""
);

export default function App() {
  const [health, setHealth] = useState("checking");
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [commentDrafts, setCommentDrafts] = useState({});

  const checkHealth = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/api/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setHealth(data.status === "ok" ? "ok" : "error");
    } catch {
      setHealth("error");
    }
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/posts`);
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || `Failed to load posts (${res.status})`);
      }
      setPosts(await res.json());
    } catch (err) {
      setError(err.message || "Could not reach backend API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    loadPosts();
  }, [checkHealth, loadPosts]);

  async function handleCreatePost(e) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${API_URL}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: content.trim() }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to create post");
      }
      const created = await res.json();
      setPosts((prev) => [created, ...prev]);
      setTitle("");
      setContent("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(post) {
    setEditingId(post.id);
    setEditTitle(post.title);
    setEditContent(post.content);
  }

  async function handleSaveEdit(postId) {
    setError("");
    try {
      const res = await fetch(`${API_URL}/posts/${postId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle.trim(),
          content: editContent.trim(),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to update post");
      }
      const updated = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? updated : p)));
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(postId) {
    setError("");
    try {
      const res = await fetch(`${API_URL}/posts/${postId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to delete post");
      }
      setPosts((prev) => prev.filter((p) => p.id !== postId));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddComment(e, postId) {
    e.preventDefault();
    const draft = commentDrafts[postId] || { author: "", text: "" };
    if (!draft.text?.trim()) return;
    setError("");
    try {
      const res = await fetch(`${API_URL}/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          author: draft.author?.trim() || "Anonymous",
          text: draft.text.trim(),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || "Failed to add comment");
      }
      const comment = await res.json();
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, comments: [...(p.comments || []), comment] }
            : p
        )
      );
      setCommentDrafts((prev) => ({
        ...prev,
        [postId]: { author: "", text: "" },
      }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <div>
          <p className="eyebrow">CSE343 · Web Development · Lab 10</p>
          <h1>Posts &amp; Comments Board</h1>
          <p className="subtitle">
            Dockerized Express + MongoDB backend with GitHub Actions CI/CD and
            Railway deployment.
          </p>
        </div>
        <div className="status-card">
          <span className={`dot dot-${health}`} />
          <div>
            <strong>
              {health === "ok"
                ? "API Healthy"
                : health === "checking"
                ? "Checking API..."
                : "API Unreachable"}
            </strong>
            <span className="api-url">{API_URL}</span>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              checkHealth();
              loadPosts();
            }}
          >
            Refresh
          </button>
        </div>
      </header>

      {error && <div className="alert">{error}</div>}

      <section className="card composer">
        <h2>New Post</h2>
        <form onSubmit={handleCreatePost} className="stack">
          <input
            type="text"
            placeholder="Post title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <textarea
            rows={3}
            placeholder="Write something..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          />
          <div className="row-end">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Publishing..." : "Publish Post"}
            </button>
          </div>
        </form>
      </section>

      <section className="posts">
        <div className="section-head">
          <h2>Posts ({posts.length})</h2>
        </div>

        {loading ? (
          <p className="muted">Loading posts...</p>
        ) : posts.length === 0 ? (
          <div className="card empty">
            No posts yet. Publish the first post above.
          </div>
        ) : (
          posts.map((post) => {
            const draft = commentDrafts[post.id] || { author: "", text: "" };
            const isEditing = editingId === post.id;
            return (
              <article key={post.id} className="card post-card">
                {isEditing ? (
                  <div className="stack">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                    <textarea
                      rows={3}
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleSaveEdit(post.id)}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="post-head">
                      <h3>{post.title}</h3>
                      <div className="actions">
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => startEdit(post)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(post.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <p className="post-body">{post.content}</p>
                  </>
                )}

                <div className="comments">
                  <h4>Comments ({post.comments?.length || 0})</h4>
                  {(post.comments || []).map((c) => (
                    <div key={c.id} className="comment">
                      <strong>{c.author}</strong>
                      <span>{c.text}</span>
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => handleAddComment(e, post.id)}
                    className="comment-form"
                  >
                    <input
                      type="text"
                      placeholder="Your name (optional)"
                      value={draft.author}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: { ...draft, author: e.target.value },
                        }))
                      }
                    />
                    <input
                      type="text"
                      placeholder="Add a comment..."
                      value={draft.text}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: { ...draft, text: e.target.value },
                        }))
                      }
                      required
                    />
                    <button type="submit" className="btn btn-ghost btn-sm">
                      Comment
                    </button>
                  </form>
                </div>
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
