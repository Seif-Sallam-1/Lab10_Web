const { MongoClient } = require("mongodb");
const app = require("./app");

const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
const databaseName = process.env.MONGO_DB || "lab10";
const collectionName = process.env.MONGO_COLLECTION || "posts";

async function startServer() {
  let client;

  if (mongoUri) {
    client = new MongoClient(mongoUri, { serverSelectionTimeoutMS: 5000 });
    try {
      await client.connect();
      const db = client.db(databaseName);
      app.locals.posts = db.collection(collectionName);
      console.log(`Connected to MongoDB database "${db.databaseName}"`);
    } catch (error) {
      console.error("Failed to connect to MongoDB:", error.message);
      await client.close();
      process.exit(1);
    }
  } else {
    console.warn(
      "MONGO_URI is not set. Starting without database connection (/api/health remains available)."
    );
  }

  const server = app.listen(port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });

  const shutdown = async () => {
    console.log("Shutting down server...");
    server.close(async () => {
      if (client) {
        await client.close();
      }
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

startServer();
