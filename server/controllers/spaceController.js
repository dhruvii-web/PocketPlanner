import SavedSpace from "../models/SavedSpace.js";

export const getSpaces = async (req, res) => {
  const spaces = await SavedSpace.find({ user: req.user._id }).sort({ updatedAt: -1 });
  res.json({ success: true, count: spaces.length, spaces });
};

export const createOrAppendSpace = async (req, res) => {
  const title = (req.body.title || "").trim();
  const content = (req.body.content || "").trim();

  if (!title) {
    return res.status(400).json({ success: false, message: "Space title is required." });
  }

  const now = new Date();
  const savedAt = `${now.toLocaleDateString()} ${now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  let space = await SavedSpace.findOne({ user: req.user._id, title });

  if (!space) {
    space = await SavedSpace.create({
      user: req.user._id,
      title,
      messages: content
        ? [{ content, sourceTitle: req.body.sourceTitle || "", savedAt }]
        : [],
    });
  } else if (content) {
    space.messages.push({ content, sourceTitle: req.body.sourceTitle || "", savedAt });
    await space.save();
  }

  res.status(201).json({ success: true, space });
};

export const deleteSpaceMessage = async (req, res) => {
  const space = await SavedSpace.findOne({ _id: req.params.id, user: req.user._id });
  if (!space) {
    return res.status(404).json({ success: false, message: "Space not found." });
  }

  space.messages = space.messages.filter(
    (msg) => String(msg._id) !== String(req.params.messageId)
  );

  if (space.messages.length === 0) {
    await space.deleteOne();
    return res.json({ success: true, deletedSpace: true, space: null });
  }

  await space.save();
  res.json({ success: true, deletedSpace: false, space });
};

export const deleteSpace = async (req, res) => {
  const space = await SavedSpace.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!space) {
    return res.status(404).json({ success: false, message: "Space not found." });
  }
  res.json({ success: true, message: "Space deleted." });
};
