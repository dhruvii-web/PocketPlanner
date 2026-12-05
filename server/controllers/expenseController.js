import Expense from "../models/Expense.js";

// ==============================
// Add Expense
// ==============================

export const addExpense = async (req, res) => {
  try {
    const {
      title,
      amount,
      category,
      type,
      paymentMethod,
      sourceAccountId,
      sourceAccountName,
      notes,
      date,
    } = req.body;

    const numericAmount = Number(amount);

    if (!title || !Number.isFinite(numericAmount) || numericAmount <= 0 || !category) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid title, positive amount, and category.",
      });
    }

    const expense = await Expense.create({
      user: req.user._id,
      title: String(title).trim(),
      amount: numericAmount,
      category,
      type: type === "Income" ? "Income" : "Expense",
      paymentMethod: paymentMethod || "Cash",
      sourceAccountId: sourceAccountId || "",
      sourceAccountName: sourceAccountName || "",
      notes: notes || "",
      date: date || Date.now(),
    });

    res.status(201).json({
      success: true,
      message: "Expense added successfully.",
      expense,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==============================
// Get All Expenses
// ==============================

export const getExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({
      user: req.user._id,
    }).sort({ date: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      count: expenses.length,
      expenses,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==============================
// Update Expense
// ==============================

export const updateExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found.",
      });
    }

    const allowed = [
      "title",
      "amount",
      "category",
      "type",
      "paymentMethod",
      "sourceAccountId",
      "sourceAccountName",
      "notes",
      "date",
    ];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        if (key === "amount") {
          const num = Number(req.body.amount);
          if (!Number.isFinite(num) || num <= 0) {
            return res.status(400).json({
              success: false,
              message: "Amount must be a positive number.",
            });
          }
          expense.amount = num;
        } else {
          expense[key] = req.body[key];
        }
      }
    }

    await expense.save();

    res.json({
      success: true,
      message: "Expense updated successfully.",
      expense,
    });
  } catch (_error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};

// ==============================
// Delete Expense
// ==============================

export const deleteExpense = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!expense) {
      return res.status(404).json({
        success: false,
        message: "Expense not found.",
      });
    }

    await expense.deleteOne();

    res.json({
      success: true,
      message: "Expense deleted successfully.",
    });
  } catch (_error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};
