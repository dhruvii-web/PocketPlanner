import mongoose from "mongoose";

const splitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    groupName: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
      trim: true,
    },

    totalAmount: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["active", "settled"],
      default: "active",
    },

    members: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },

    expenses: {
      type: Array,
      default: [],
    },

    settlements: {
      type: Array,
      default: [],
    },

    pendingPayments: {
      type: Array,
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model("Split", splitSchema);
