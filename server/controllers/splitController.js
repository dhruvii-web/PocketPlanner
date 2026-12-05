import Split from "../models/Split.js";

const buildSplitPayload = (body, existing = null) => ({
  groupName: (body.groupName ?? body.name ?? existing?.groupName ?? "").trim(),
  description: body.description ?? existing?.description ?? "",
  totalAmount: Math.max(0, Number(body.totalAmount ?? existing?.totalAmount ?? 0)),
  status: body.status ?? existing?.status ?? "active",
  members: Array.isArray(body.members) ? body.members : existing?.members ?? [],
  expenses: Array.isArray(body.expenses) ? body.expenses : existing?.expenses ?? [],
  settlements: Array.isArray(body.settlements) ? body.settlements : existing?.settlements ?? [],
  pendingPayments: Array.isArray(body.pendingPayments) ? body.pendingPayments : existing?.pendingPayments ?? [],
});

export const getSplits = async (req, res) => {
  const splits = await Split.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: splits.length,
    splits,
  });
};

export const createSplit = async (req, res) => {
  const payload = buildSplitPayload(req.body);

  if (!payload.groupName) {
    return res.status(400).json({
      success: false,
      message: "Bill/group name is required.",
    });
  }

  const split = await Split.create({
    user: req.user._id,
    ...payload,
  });

  res.status(201).json({
    success: true,
    message: "Split group created successfully.",
    split,
  });
};

export const updateSplit = async (req, res) => {
  const existing = await Split.findOne({ _id: req.params.id, user: req.user._id });

  if (!existing) {
    return res.status(404).json({
      success: false,
      message: "Split not found.",
    });
  }

  const payload = buildSplitPayload(req.body, existing);
  if (!payload.groupName) {
    return res.status(400).json({
      success: false,
      message: "Bill/group name is required.",
    });
  }

  Object.assign(existing, payload);
  await existing.save();

  res.json({
    success: true,
    message: "Split updated successfully.",
    split: existing,
  });
};

export const deleteSplit = async (req, res) => {
  const split = await Split.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!split) {
    return res.status(404).json({
      success: false,
      message: "Split not found.",
    });
  }

  res.json({
    success: true,
    message: "Split deleted successfully.",
  });
};
