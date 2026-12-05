import Reminder from "../models/Reminder.js";

export const getReminders = async (req, res) => {
  const reminders = await Reminder.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ success: true, count: reminders.length, reminders });
};

export const createReminder = async (req, res) => {
  const title = (req.body.title || "").trim();
  if (!title) {
    return res.status(400).json({ success: false, message: "Reminder title is required." });
  }

  const reminder = await Reminder.create({
    user: req.user._id,
    title,
    description: req.body.description || "",
    frequency: req.body.frequency || "daily",
    completed: Boolean(req.body.completed),
    dueTime: req.body.dueTime || "",
  });

  res.status(201).json({ success: true, reminder });
};

export const updateReminder = async (req, res) => {
  const reminder = await Reminder.findOne({ _id: req.params.id, user: req.user._id });
  if (!reminder) {
    return res.status(404).json({ success: false, message: "Reminder not found." });
  }

  ["title", "description", "frequency", "completed", "dueTime"].forEach((field) => {
    if (req.body[field] !== undefined) {
      reminder[field] = req.body[field];
    }
  });

  await reminder.save();
  res.json({ success: true, reminder });
};

export const deleteReminder = async (req, res) => {
  const reminder = await Reminder.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!reminder) {
    return res.status(404).json({ success: false, message: "Reminder not found." });
  }
  res.json({ success: true, message: "Reminder deleted." });
};
