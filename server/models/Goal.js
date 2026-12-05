import mongoose from "mongoose";

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      default: "General",
      trim: true,
    },

    targetAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    savedAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    frequency: {
      type: String,
      enum: ["monthly", "quarterly", "yearly"],
      default: "monthly",
    },

    monthlyInvestment: {
      type: Number,
      default: 0,
      min: 0,
    },

    reminderFrequency: {
      type: String,
      enum: ["daily", "weekly", "monthly"],
      default: "daily",
    },

    targetDate: {
      type: String,
      default: "",
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    achieved: {
      type: Boolean,
      default: false,
    },

    status: {
      type: String,
      enum: ["In Progress", "Paused", "Completed"],
      default: "In Progress",
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Goal", goalSchema);
