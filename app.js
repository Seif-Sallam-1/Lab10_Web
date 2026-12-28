const express = require("express");
const cors = require("cors");
const { ObjectId } = require("mongodb");

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
  })
);
app.use(express.json());

function toPostResponse(post) {
  return {
    id: post._id.toHexString(),
    title: post.title,
    content: post.content,
    comments: (post.comments || []).map((comment) => ({
      id: comment._id.toHexString(),
      author: comment.author,
      text: comment.text,
    })),
  };
}

function parsePostId(id) {
  return ObjectId.isValid(id) ? new ObjectId(id) : null;
}

function getPostsCollection(req, res) {
  const posts = req.app.locals.posts;
  if (!posts) {
    res.status(503).json({ error: "Database not connected" });
    return null;
  }
  return posts;
}

app.get("/", (req, res) => {
  res.json({
    message: "CSE343 Lab 10 Posts API",
    health: "/api/health",
    endpoints: [
      "GET /api/health",
      "POST /posts",
      "GET /posts",
      "GET /posts/:id",
      "PUT /posts/:id",
      "DELETE /posts/:id",
      "POST /posts/:id/comments",
      "GET /posts/:id/comments",
    ],
  });
});

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.post("/posts", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const title = typeof req.body?.title === "string" ? req.body.title.trim() : "";
  const content =
    typeof req.body?.content === "string" ? req.body.content.trim() : "";
  if (!title || !content) {
    return res.status(400).json({ error: "Title and content are required" });
  }

  const post = {
    title,
    content,
    comments: [],
  };
  const result = await posts.insertOne(post);
  res.status(201).json(toPostResponse({ ...post, _id: result.insertedId }));
});

app.get("/posts", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const results = await posts.find().toArray();
  res.json(results.map(toPostResponse));
});

app.get("/posts/:id", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const postId = parsePostId(req.params.id);
  const post = postId ? await posts.findOne({ _id: postId }) : null;
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }
  res.json(toPostResponse(post));
});

app.put("/posts/:id", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const postId = parsePostId(req.params.id);
  if (!postId) {
    return res.status(404).json({ error: "Post not found" });
  }

  const updates = {};
  if (req.body?.title !== undefined) updates.title = String(req.body.title).trim();
  if (req.body?.content !== undefined) {
    updates.content = String(req.body.content).trim();
  }
  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: "No fields provided to update" });
  }

  const result = await posts.updateOne({ _id: postId }, { $set: updates });
  if (!result.matchedCount) {
    return res.status(404).json({ error: "Post not found" });
  }

  res.json(toPostResponse(await posts.findOne({ _id: postId })));
});

app.delete("/posts/:id", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const postId = parsePostId(req.params.id);
  const post = postId ? await posts.findOneAndDelete({ _id: postId }) : null;
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  res.json({ message: "Post deleted", post: toPostResponse(post) });
});

app.post("/posts/:id/comments", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const postId = parsePostId(req.params.id);
  if (!postId) {
    return res.status(404).json({ error: "Post not found" });
  }

  const text = String(req.body?.text ?? req.body?.content ?? "").trim();
  if (!text) {
    return res.status(400).json({ error: "Comment text is required" });
  }

  const author = String(req.body?.author || "Anonymous").trim() || "Anonymous";
  const comment = {
    _id: new ObjectId(),
    author,
    text,
  };
  const result = await posts.updateOne(
    { _id: postId },
    { $push: { comments: comment } }
  );
  if (!result.matchedCount) {
    return res.status(404).json({ error: "Post not found" });
  }

  res.status(201).json({
    id: comment._id.toHexString(),
    author: comment.author,
    text: comment.text,
  });
});

app.get("/posts/:id/comments", async (req, res) => {
  const posts = getPostsCollection(req, res);
  if (!posts) return;

  const postId = parsePostId(req.params.id);
  const post = postId ? await posts.findOne({ _id: postId }) : null;
  if (!post) {
    return res.status(404).json({ error: "Post not found" });
  }

  res.json(toPostResponse(post).comments);
});

app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON body" });
  }
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Internal server error" });
});

module.exports = app;
