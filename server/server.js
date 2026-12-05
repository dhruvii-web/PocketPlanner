

import "dotenv/config";
import app from "./app.js";
import connectDB from "./config/db.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is required");
    }

    await connectDB();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Pocket Planner backend running on port ${PORT}`);
    });
    app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "API is working!"
  });
});
  } catch (error) {
    console.error("Failed to start backend:", error.message);
    process.exit(1);
  }
};

startServer();
