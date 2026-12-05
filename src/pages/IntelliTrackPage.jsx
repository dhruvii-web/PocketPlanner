import { useEffect, useMemo, useState } from "react";
import {
  addExpense,
  deleteExpense,
  getExpenses,
  updateExpense,
} from "../services/expenseService";
import {
  createAccount,
  deleteAccount,
  getAccounts,
  updateAccount,
} from "../services/accountService";

const categories = [
  "🍔 Food",
  "🛍️ Shopping",
  "🏠 Rent",
  "💡 Bills",
  "🎬 Entertainment",
  "🚗 Transport",
  "💊 Health",
  "📚 Education",
  "🎁 Gifts",
  "💼 Work",
  "Other",
];

const bankPresets = [
  "State Bank of India",
  "HDFC Bank",
  "ICICI Bank",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Punjab National Bank",
  "Bank of Baroda",
  "Canara Bank",
  "Union Bank of India",
  "IndusInd Bank",
];

const accountTypeLabels = {
  bank: "Bank Account",
  credit_card: "Credit Card",
  debit_card: "Debit Card",
};

const paymentMethodForAccount = (account) => {
  if (!account) return "Cash";
  if (account.accountType === "credit_card") return "Credit Card";
  if (account.accountType === "debit_card") return "Debit Card";
  return "Bank Transfer";
};

const normalizeExpense = (expense) => ({
  id: expense._id,
  amount: Number(expense.amount || 0),
  merchant: expense.title,
  category: expense.category,
  type: (expense.type || "Expense").toLowerCase(),
  description: expense.notes || "",
  paymentMethod: expense.paymentMethod || "Cash",
  sourceAccountId: expense.sourceAccountId || "",
  sourceAccountName: expense.sourceAccountName || "",
  date: new Date(expense.date).toLocaleDateString(),
  time: new Date(expense.date).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  }),
  createdAt: expense.createdAt,
  updatedAt: expense.updatedAt,
  isConfirmed: expense.category !== "Uncategorized",
});

const normalizeAccount = (account) => ({
  ...account,
  id: account._id || account.id,
});

const IntelliTrackPage = () => {
  const [transactions, setTransactions] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accountLoading, setAccountLoading] = useState(false);
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [category, setCategory] = useState("");
  const [type, setType] = useState("expense");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState("");
  const [banner, setBanner] = useState({ type: "", text: "" });
  const [accountForm, setAccountForm] = useState({
    accountType: "bank",
    institutionName: "State Bank of India",
    accountName: "",
    last4: "",
    provider: "manual",
    currency: "INR",
    isPrimary: false,
  });

  const notify = (text, msgType = "success") => {
    setBanner({ type: msgType, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 3500);
  };

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        setLoading(true);
        const [expenseData, accountData] = await Promise.all([
          getExpenses(),
          getAccounts(),
        ]);

        if (!active) return;
        setTransactions(expenseData.map(normalizeExpense));
        const normalizedAccounts = accountData.map(normalizeAccount);
        setAccounts(normalizedAccounts);

        const primaryAccount =
          normalizedAccounts.find((account) => account.isPrimary) || normalizedAccounts[0];
        if (primaryAccount) {
          setSelectedAccountId(primaryAccount.id);
        }
      } catch (error) {
        if (active) {
          notify(error?.userMessage || "Unable to load IntelliTrack data.", "error");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadData();
    return () => {
      active = false;
    };
  }, []);

  const merchantMemory = useMemo(() => {
    const memory = {};
    transactions
      .slice()
      .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
      .forEach((transaction) => {
        const merchantKey = transaction.merchant.toLowerCase();
        if (!memory[merchantKey] && transaction.category && transaction.category !== "Uncategorized") {
          memory[merchantKey] = transaction.category;
        }
      });
    return memory;
  }, [transactions]);

  const linkedAccountsCount = accounts.length;
  const totalExpenses = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );
  const totalIncome = useMemo(
    () =>
      transactions
        .filter((t) => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0),
    [transactions]
  );
  const balance = totalIncome - totalExpenses;
  const expenses = transactions.filter((t) => t.type === "expense");
  const income = transactions.filter((t) => t.type === "income");
  const unconfirmed = expenses.filter((t) => !t.isConfirmed);

  let displayTransactions = transactions;
  if (filter === "expense") displayTransactions = expenses;
  else if (filter === "income") displayTransactions = income;
  else if (filter === "unconfirmed") displayTransactions = unconfirmed;

  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    displayTransactions = displayTransactions.filter(
      (t) =>
        t.merchant.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }

  const categoryBreakdown = {};
  expenses.forEach((transaction) => {
    categoryBreakdown[transaction.category] =
      (categoryBreakdown[transaction.category] || 0) + transaction.amount;
  });

  const resetForm = () => {
    setEditingId(null);
    setAmount("");
    setMerchant("");
    setCategory("");
    setDescription("");
    setType("expense");
    setSelectedAccountId(accounts[0]?.id || "");
  };

  const handleAddTransaction = async () => {
    const numericAmount = parseFloat(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0 || !merchant.trim()) {
      notify("Please enter a valid positive amount and merchant name.", "error");
      return;
    }

    const account =
      accounts.find((item) => String(item.id) === String(selectedAccountId)) || null;
    const detectedCategory =
      category || merchantMemory[merchant.trim().toLowerCase()] || "Uncategorized";

    const payload = {
      title: merchant.trim(),
      amount: numericAmount,
      category: detectedCategory,
      type: type === "income" ? "Income" : "Expense",
      paymentMethod: paymentMethodForAccount(account),
      sourceAccountId: account?.id || "",
      sourceAccountName: account
        ? `${account.institutionName} • ${account.accountName}`
        : "",
      notes: description.trim(),
    };

    try {
      if (editingId) {
        const updated = await updateExpense(editingId, payload);
        setTransactions((prev) =>
          prev.map((t) => (t.id === editingId ? normalizeExpense(updated) : t))
        );
        notify("Transaction updated.");
      } else {
        const created = await addExpense(payload);
        setTransactions((prev) => [normalizeExpense(created), ...prev]);
        notify("Transaction added.");
      }
      resetForm();
    } catch (error) {
      notify(error?.userMessage || "Unable to save transaction.", "error");
    }
  };

  const editTransaction = (transaction) => {
    setEditingId(transaction.id);
    setAmount(String(transaction.amount));
    setMerchant(transaction.merchant);
    setCategory(transaction.category);
    setType(transaction.type);
    setDescription(transaction.description || "");
    setSelectedAccountId(transaction.sourceAccountId || selectedAccountId);
  };

  const confirmCategory = async (transactionId, newCategory) => {
    const transaction = transactions.find((item) => item.id === transactionId);
    if (!transaction) return;

    try {
      const updated = await updateExpense(transactionId, {
        title: transaction.merchant,
        amount: transaction.amount,
        category: newCategory === "Uncategorized" ? "Other" : newCategory,
        type: transaction.type === "income" ? "Income" : "Expense",
        paymentMethod: transaction.paymentMethod,
        sourceAccountId: transaction.sourceAccountId || "",
        sourceAccountName: transaction.sourceAccountName || "",
        notes: transaction.description,
      });

      setTransactions((prev) =>
        prev.map((item) => (item.id === transactionId ? normalizeExpense(updated) : item))
      );
      notify("Category confirmed.");
    } catch (error) {
      notify(error?.userMessage || "Unable to confirm category.", "error");
    }
  };

  const deleteTransaction = async (id) => {
    try {
      await deleteExpense(id);
      setTransactions((prev) => prev.filter((item) => item.id !== id));
      if (editingId === id) resetForm();
      notify("Transaction deleted.");
    } catch (error) {
      notify(error?.userMessage || "Unable to delete transaction.", "error");
    }
  };

  const handleAddAccount = async () => {
    if (!accountForm.institutionName.trim() || !accountForm.accountName.trim()) {
      notify("Please enter bank/card institution and account name.", "error");
      return;
    }

    try {
      setAccountLoading(true);
      const account = await createAccount({
        ...accountForm,
        last4: accountForm.last4.trim(),
        institutionName: accountForm.institutionName.trim(),
        accountName: accountForm.accountName.trim(),
        status: "connected",
      });

      const normalized = normalizeAccount(account);
      setAccounts((prev) => [normalized, ...prev]);
      setSelectedAccountId(normalized.id);
      setShowAccountForm(false);
      setAccountForm({
        accountType: "bank",
        institutionName: "State Bank of India",
        accountName: "",
        last4: "",
        provider: "manual",
        currency: "INR",
        isPrimary: false,
      });
      notify("Linked account saved.");
    } catch (error) {
      notify(error?.userMessage || "Unable to save account.", "error");
    } finally {
      setAccountLoading(false);
    }
  };

  const handleSetPrimaryAccount = async (accountId) => {
    try {
      const target = accounts.find((a) => String(a.id) === String(accountId));
      if (!target) return;
      const updated = await updateAccount(accountId, {
        ...target,
        isPrimary: true,
      });
      setAccounts((prev) =>
        prev.map((account) => ({
          ...account,
          isPrimary: String(account.id) === String(updated.id),
        }))
      );
      setSelectedAccountId(updated.id);
      notify("Primary account updated.");
    } catch (error) {
      notify(error?.userMessage || "Unable to update account.", "error");
    }
  };

  const handleDeleteAccount = async (accountId) => {
    try {
      await deleteAccount(accountId);
      setAccounts((prev) =>
        prev.filter((account) => String(account.id) !== String(accountId))
      );
      if (String(selectedAccountId) === String(accountId)) {
        setSelectedAccountId("");
      }
      notify("Linked account removed.");
    } catch (error) {
      notify(error?.userMessage || "Unable to delete account.", "error");
    }
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-full bg-[#f5efe6]">
      {/* Left Column */}
      <div className="w-full lg:w-[400px] shrink-0 border-b lg:border-b-0 lg:border-r border-black/10 bg-[#f8f4ee] p-5 flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-serif text-[#5a1a1a]">IntelliTrack</h1>
          <p className="text-xs text-gray-600 mt-1">
            Bank accounts, cards, and expenses synced to MongoDB.
          </p>
        </div>

        {banner.text && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border ${
              banner.type === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-green-50 border-green-200 text-green-700"
            }`}
          >
            {banner.text}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div className="bg-green-100 rounded-2xl p-4">
            <p className="text-xs text-green-700 font-medium">Income</p>
            <p className="text-xl font-bold text-green-800 mt-1">
              ₹{totalIncome.toLocaleString()}
            </p>
          </div>
          <div className="bg-red-100 rounded-2xl p-4">
            <p className="text-xs text-red-700 font-medium">Expenses</p>
            <p className="text-xl font-bold text-red-800 mt-1">
              ₹{totalExpenses.toLocaleString()}
            </p>
          </div>
          <div
            className={`rounded-2xl p-4 ${balance >= 0 ? "bg-blue-100" : "bg-orange-100"}`}
          >
            <p
              className={`text-xs font-medium ${
                balance >= 0 ? "text-blue-700" : "text-orange-700"
              }`}
            >
              Balance
            </p>
            <p
              className={`text-xl font-bold mt-1 ${
                balance >= 0 ? "text-blue-800" : "text-orange-800"
              }`}
            >
              ₹{balance.toLocaleString()}
            </p>
          </div>
          <div className="bg-purple-100 rounded-2xl p-4">
            <p className="text-xs text-purple-700 font-medium">Linked Accounts</p>
            <p className="text-xl font-bold text-purple-800 mt-1">
              {linkedAccountsCount}
            </p>
          </div>
        </div>

        {unconfirmed.length > 0 && (
          <div className="bg-yellow-100 rounded-2xl p-4 border-l-4 border-yellow-600">
            <p className="text-xs font-semibold text-yellow-800">
              ⚠️ {unconfirmed.length} unconfirmed transaction
              {unconfirmed.length !== 1 ? "s" : ""}
            </p>
            <p className="text-xs text-yellow-700 mt-1">
              Confirm or edit categories on the right.
            </p>
          </div>
        )}

        {/* Linked Accounts */}
        <div className="bg-white rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-[#5a1a1a] text-sm">
              Linked Bank / Card Accounts
            </h3>
            <button
              type="button"
              onClick={() => setShowAccountForm((c) => !c)}
              className="text-xs px-3 py-1.5 rounded-lg bg-[#5a1a1a] text-white hover:bg-[#471414] transition cursor-pointer"
            >
              {showAccountForm ? "Close" : "+ Link Account"}
            </button>
          </div>

          {showAccountForm && (
            <div className="space-y-3 mb-4">
              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">
                  Account Type
                </label>
                <select
                  value={accountForm.accountType}
                  onChange={(e) =>
                    setAccountForm({ ...accountForm, accountType: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                >
                  <option value="bank">Bank Account</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="debit_card">Debit Card</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">
                  Bank / Card Provider
                </label>
                <input
                  list="bank-presets"
                  type="text"
                  value={accountForm.institutionName}
                  onChange={(e) =>
                    setAccountForm({ ...accountForm, institutionName: e.target.value })
                  }
                  placeholder="State Bank of India"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
                <datalist id="bank-presets">
                  {bankPresets.map((bank) => (
                    <option key={bank} value={bank} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="text-xs font-semibold text-gray-700 mb-1 block">
                  Account Name
                </label>
                <input
                  type="text"
                  value={accountForm.accountName}
                  onChange={(e) =>
                    setAccountForm({ ...accountForm, accountName: e.target.value })
                  }
                  placeholder="Primary savings account"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1 block">
                    Last 4 Digits
                  </label>
                  <input
                    type="text"
                    value={accountForm.last4}
                    onChange={(e) =>
                      setAccountForm({
                        ...accountForm,
                        last4: e.target.value.replace(/[^0-9]/g, "").slice(0, 4),
                      })
                    }
                    placeholder="1234"
                    maxLength="4"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-700 mb-1 block">
                    Provider
                  </label>
                  <select
                    value={accountForm.provider}
                    onChange={(e) =>
                      setAccountForm({ ...accountForm, provider: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  >
                    <option value="manual">Manual</option>
                    <option value="plaid">Plaid</option>
                    <option value="razorpay">Razorpay</option>
                    <option value="stripe">Stripe</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleAddAccount}
                  disabled={accountLoading}
                  className="flex-1 px-4 py-2 bg-[#5a1a1a] text-white rounded-lg hover:bg-[#4a0f0f] transition font-medium text-xs disabled:opacity-60 cursor-pointer"
                >
                  {accountLoading ? "Saving..." : "Save Account"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAccountForm(false)}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition font-medium text-xs cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            {accounts.length === 0 ? (
              <p className="text-xs text-gray-500">
                No linked accounts yet. Link your bank or card to track funding sources.
              </p>
            ) : (
              accounts.map((account) => (
                <div
                  key={account.id}
                  className={`rounded-xl border p-3.5 ${
                    String(selectedAccountId) === String(account.id)
                      ? "border-[#5a1a1a] bg-[#fffaf4]"
                      : "border-gray-200 bg-gray-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-sm text-gray-900">
                        {account.institutionName}
                      </p>
                      <p className="text-xs text-gray-600">{account.accountName}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {accountTypeLabels[account.accountType]}
                        {account.last4 ? ` •••• ${account.last4}` : ""}
                      </p>
                    </div>
                    {account.isPrimary && (
                      <span className="px-2 py-0.5 rounded-full text-[11px] bg-green-100 text-green-700">
                        Primary
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedAccountId(account.id)}
                      className="px-2.5 py-1 text-[11px] rounded-lg bg-white border border-gray-300 hover:bg-gray-100 cursor-pointer"
                    >
                      Use
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetPrimaryAccount(account.id)}
                      className="px-2.5 py-1 text-[11px] rounded-lg bg-[#5a1a1a] text-white hover:bg-[#471414] cursor-pointer"
                    >
                      Set Primary
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAccount(account.id)}
                      className="px-2.5 py-1 text-[11px] rounded-lg bg-red-100 text-red-700 hover:bg-red-200 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add/Edit Transaction */}
        <div className="bg-white rounded-2xl p-5 shadow-xs">
          <h3 className="font-semibold text-[#5a1a1a] mb-4 text-sm">
            {editingId ? "Edit Transaction" : "Add Transaction"}
          </h3>

          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1.5 block">
                Type
              </label>
              <div className="flex gap-2">
                {["expense", "income"].map((transactionType) => (
                  <button
                    key={transactionType}
                    type="button"
                    onClick={() => setType(transactionType)}
                    className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                      type === transactionType
                        ? transactionType === "expense"
                          ? "bg-red-500 text-white"
                          : "bg-green-500 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {transactionType === "expense" ? "💸 Expense" : "💰 Income"}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">
                Amount (₹)
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#5a1a1a]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">
                Merchant / Source
              </label>
              <input
                type="text"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
                placeholder="e.g., Swiggy, Amazon, Salary"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#5a1a1a]"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#5a1a1a]"
              >
                <option value="">
                  {merchantMemory[merchant.toLowerCase()]
                    ? `✓ Auto: ${merchantMemory[merchant.toLowerCase()]}`
                    : "Select category"}
                </option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">
                Funding Source
              </label>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#5a1a1a]"
              >
                <option value="">Cash / Manual</option>
                {accounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.institutionName} • {account.accountName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-gray-700 mb-1 block">
                Notes
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Additional details..."
                rows="2"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-[#5a1a1a] resize-none"
              />
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              type="button"
              onClick={handleAddTransaction}
              className="flex-1 px-4 py-2 bg-[#5a1a1a] text-white rounded-lg hover:bg-[#4a0f0f] transition font-medium text-sm cursor-pointer"
            >
              {editingId ? "Update" : "Add"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="flex-1 px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition font-medium text-sm cursor-pointer"
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Right Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="border-b border-black/10 bg-[#f8f4ee] p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { key: "all", label: "All", icon: "📋" },
              { key: "expense", label: "Expenses", icon: "💸" },
              { key: "income", label: "Income", icon: "💰" },
              unconfirmed.length > 0 && {
                key: "unconfirmed",
                label: `Unconfirmed (${unconfirmed.length})`,
                icon: "⚠️",
              },
            ]
              .filter(Boolean)
              .map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-lg font-medium text-xs transition cursor-pointer ${
                    filter === tab.key
                      ? "bg-[#5a1a1a] text-white"
                      : "bg-white text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  {tab.icon} {tab.label}
                </button>
              ))}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search merchant or category..."
            className="px-3 py-1.5 bg-white border border-gray-300 rounded-lg text-xs w-full sm:w-56"
          />
        </div>

        <div className="flex-1 p-4 md:p-6 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-gray-500">Loading IntelliTrack data...</p>
            </div>
          ) : displayTransactions.length === 0 ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <p className="text-gray-400 text-4xl mb-2">📊</p>
                <p className="text-gray-500 text-sm">
                  No matching transactions yet. Add one on the left!
                </p>
              </div>
            </div>
          ) : (
            <>
              {filter === "expense" &&
                Object.keys(categoryBreakdown).length > 0 &&
                totalExpenses > 0 && (
                  <div className="bg-white rounded-2xl p-5 shadow-xs">
                    <h3 className="font-semibold text-[#5a1a1a] mb-4 text-sm">
                      Breakdown by Category
                    </h3>
                    <div className="space-y-3">
                      {Object.entries(categoryBreakdown)
                        .sort(([, a], [, b]) => b - a)
                        .map(([itemCategory, itemAmount]) => (
                          <div key={itemCategory}>
                            <div className="flex justify-between mb-1 text-xs">
                              <span className="font-medium text-gray-700">
                                {itemCategory}
                              </span>
                              <span className="font-bold text-[#5a1a1a]">
                                ₹{itemAmount.toLocaleString()}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div
                                className="bg-[#5a1a1a] h-2 rounded-full"
                                style={{
                                  width: `${Math.min(100, (itemAmount / totalExpenses) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

              {displayTransactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className={`bg-white rounded-2xl p-5 shadow-xs border-l-4 ${
                    transaction.type === "income"
                      ? "border-green-500"
                      : "border-red-500"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <h4 className="font-semibold text-gray-900">
                          {transaction.merchant}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            transaction.type === "income"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                          }`}
                        >
                          {transaction.type === "income" ? "Income" : "Expense"}
                        </span>
                        {transaction.sourceAccountName && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                            {transaction.sourceAccountName}
                          </span>
                        )}
                      </div>

                      <p
                        className={`text-xl font-bold ${
                          transaction.type === "income"
                            ? "text-green-700"
                            : "text-red-700"
                        }`}
                      >
                        {transaction.type === "income" ? "+" : "-"}₹
                        {transaction.amount.toLocaleString()}
                      </p>

                      <div className="flex gap-3 mt-2 text-xs text-gray-500 flex-wrap">
                        <span>📅 {transaction.date}</span>
                        <span>🕒 {transaction.time}</span>
                        <span>🏷️ {transaction.category}</span>
                        <span>💳 {transaction.paymentMethod}</span>
                      </div>

                      {transaction.description && (
                        <p className="text-xs text-gray-600 mt-2">
                          {transaction.description}
                        </p>
                      )}
                    </div>

                    <div className="flex gap-2">
                      {!transaction.isConfirmed &&
                        transaction.type === "expense" && (
                          <button
                            type="button"
                            onClick={() =>
                              confirmCategory(
                                transaction.id,
                                merchantMemory[transaction.merchant.toLowerCase()] ||
                                  "Other"
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-yellow-100 text-yellow-800 text-xs font-medium hover:bg-yellow-200 cursor-pointer"
                          >
                            Confirm
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => editTransaction(transaction)}
                        className="px-3 py-1.5 rounded-lg bg-gray-100 text-gray-700 text-xs font-medium hover:bg-gray-200 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTransaction(transaction.id)}
                        className="px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-medium hover:bg-red-200 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default IntelliTrackPage;
