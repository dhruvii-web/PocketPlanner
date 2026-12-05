import mongoose from "mongoose";

const normalizeMongoUri = (uri) => {
  const idx = uri.indexOf("://");
  const lastAt = uri.lastIndexOf("@");

  if (idx === -1 || lastAt === -1 || lastAt <= idx + 3) {
    return uri;
  }

  const userInfo = uri.slice(idx + 3, lastAt);
  if (!userInfo.includes("@")) {
    return uri;
  }

  return `${uri.slice(0, idx + 3)}${userInfo.replace(/@/g, "%40")}${uri.slice(lastAt)}`;
};

const connectDB = async () => {
  const rawUri = process.env.MONGO_URI;

if (!rawUri) {
  throw new Error("MONGO_URI environment variable is required");
}
  const mongoUri = normalizeMongoUri(rawUri);

  try {
    const url = new URL(mongoUri);
    console.log("MongoDB host:", url.hostname);
    console.log("MongoDB database:", url.pathname.replace(/^\//, "") || "PocketPlanner");

    const conn = await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
    console.log(`MongoDB connected: ${conn.connection.host}`);
    return conn;
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);

    if (
      process.env.NODE_ENV !== "production" &&
      !mongoUri.startsWith("mongodb://127.0.0.1") &&
      !mongoUri.startsWith("mongodb://localhost")
    ) {
      const fallbackUri = "mongodb://127.0.0.1:27017/PocketPlanner";
      console.warn("Falling back to local MongoDB:", fallbackUri);
      const conn = await mongoose.connect(fallbackUri, { serverSelectionTimeoutMS: 5000 });
      console.log(`MongoDB connected (local fallback): ${conn.connection.host}`);
      return conn;
    }

    throw err;
  }
};

export default connectDB;
