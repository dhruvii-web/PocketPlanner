import mongoose from "mongoose";

const spaceMessageSchema = new mongoose.Schema(
  {
    content: {
      type: String,
      required: true,
    },
    sourceTitle: {
      type: String,
      default: "",
    },
    savedAt: {
      type: String,
      default: "",
    },
  },
  { timestamps: true }
);

const savedSpaceSchema = new mongoose.Schema(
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

    messages: {
      type: [spaceMessageSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("SavedSpace", savedSpaceSchema);
