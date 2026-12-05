import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import userRoutes from "./routes/userRoutes.js";
import expenseRoutes from "./routes/expenseRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import dashboardRoutes from "./routes/dashboardRoutes.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";
import payzoRoutes from "./routes/payzoRoutes.js";
import goalRoutes from "./routes/goalRoutes.js";
import tripRoutes from "./routes/tripRoutes.js";
import splitRoutes from "./routes/splitRoutes.js";
import accountRoutes from "./routes/accountRoutes.js";
import reminderRoutes from "./routes/reminderRoutes.js";
import spaceRoutes from "./routes/spaceRoutes.js";
import chatRoutes from "./routes/chatRoutes.js";
import { errorHandler, notFound } from "./middleware/errorMiddleware.js";

dotenv.config();

const app = express();

app.disable("x-powered-by");


const allowedOrigins = (
  process.env.CORS_ORIGIN ||
  process.env.CLIENT_URL ||
  "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/payzo", payzoRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api/splits", splitRoutes);
app.use("/api/accounts", accountRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/spaces", spaceRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/guide", chatRoutes);

app.get("/", (req, res) => {
  res.json({ success: true, message: "Pocket Planner Backend Running" });
});

app.get("/api/health", (req, res) => {
  res.json({ success: true, status: "ok" });
});

app.get("/api/test", (req, res) => {
  res.json({
    success: true,
    message: "API is working!"
  });
});


app.use(notFound);
app.use(errorHandler);

export default app;
