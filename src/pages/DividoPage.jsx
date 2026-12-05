import { useEffect, useState } from "react";
import {
  createSplit,
  deleteSplit,
  getSplits,
  updateSplit,
} from "../services/splitService";

const makeId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

export default function DividoPage() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateBill, setShowCreateBill] = useState(false);
  const [showAddMember, setShowAddMember] = useState(false);
  const [selectedBillId, setSelectedBillId] = useState(null);
  const [viewMode, setViewMode] = useState("active");
  const [banner, setBanner] = useState({ type: "", text: "" });

  const [billForm, setBillForm] = useState({
    name: "",
    totalAmount: "",
    description: "",
  });

  const [memberForm, setMemberForm] = useState({
    name: "",
    phone: "",
    email: "",
  });

  const [expenseForm, setExpenseForm] = useState({
    description: "",
    amount: "",
    paidBy: "",
  });

  const notify = (text, type = "success") => {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 3500);
  };

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        setLoading(true);
        const list = await getSplits();
        if (active) setBills(list);
      } catch (error) {
        if (active) notify(error?.userMessage || "Unable to load Divido bills.", "error");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const persistBillUpdate = async (billId, updater, successMessage) => {
    const target = bills.find((b) => b.id === billId);
    if (!target) return;

    const updatedPayload = updater(target);
    try {
      const saved = await updateSplit(billId, updatedPayload);
      setBills((prev) => prev.map((b) => (b.id === billId ? saved : b)));
      if (successMessage) notify(successMessage);
    } catch (error) {
      notify(error?.userMessage || "Unable to update bill.", "error");
    }
  };

  const handleCreateBill = async () => {
    const total = parseFloat(billForm.totalAmount);
    if (!billForm.name.trim() || !Number.isFinite(total) || total <= 0) {
      notify("Please enter a bill name and positive total amount.", "error");
      return;
    }

    try {
      const created = await createSplit({
        name: billForm.name.trim(),
        totalAmount: total,
        description: billForm.description.trim(),
        members: [{ id: makeId(), name: "You", phone: "self", email: "", settled: false }],
        expenses: [],
        settlements: [],
        pendingPayments: [],
        status: "active",
      });

      setBills((prev) => [created, ...prev]);
      setSelectedBillId(created.id);
      setBillForm({ name: "", totalAmount: "", description: "" });
      setShowCreateBill(false);
      notify("Split bill created!");
    } catch (error) {
      notify(error?.userMessage || "Unable to create bill.", "error");
    }
  };

  const handleAddMember = async (billId) => {
    if (!memberForm.name.trim()) {
      notify("Please enter member name.", "error");
      return;
    }

    await persistBillUpdate(
      billId,
      (bill) => ({
        ...bill,
        members: [
          ...bill.members,
          {
            id: makeId(),
            name: memberForm.name.trim(),
            phone: memberForm.phone.trim(),
            email: memberForm.email.trim(),
            settled: false,
          },
        ],
      }),
      "Member added."
    );

    setMemberForm({ name: "", phone: "", email: "" });
    setShowAddMember(false);
  };

  const handleAddExpense = async (billId) => {
    const amount = parseFloat(expenseForm.amount);
    if (!expenseForm.description.trim() || !Number.isFinite(amount) || amount <= 0 || !expenseForm.paidBy) {
      notify("Please enter expense description, positive amount, and payer.", "error");
      return;
    }

    await persistBillUpdate(
      billId,
      (bill) => ({
        ...bill,
        expenses: [
          ...bill.expenses,
          {
            id: makeId(),
            description: expenseForm.description.trim(),
            amount,
            paidBy: expenseForm.paidBy,
            timestamp: new Date().toISOString(),
          },
        ],
      }),
      "Expense logged."
    );

    setExpenseForm({ description: "", amount: "", paidBy: "" });
  };

  const handleRequestPayment = async (bill, settlement) => {
    const toMember = bill.members.find((m) => m.name === settlement.from) || {
      name: settlement.from,
      phone: "",
      email: "",
    };

    const paymentRequest = {
      id: makeId(),
      billId: bill.id,
      billName: bill.name,
      fromMember: settlement.to,
      toMember: toMember.name,
      toPhone: toMember.phone || "",
      toEmail: toMember.email || "",
      amount: settlement.amount,
      status: "pending",
      createdAt: new Date().toISOString(),
      message: `Hi ${toMember.name}, please settle ₹${settlement.amount} to ${settlement.to} for "${bill.name}".`,
    };

    await persistBillUpdate(
      bill.id,
      (current) => ({
        ...current,
        pendingPayments: [...(current.pendingPayments || []), paymentRequest],
      }),
      `Payment request created for ${toMember.name}.`
    );
  };

  const handleSettlePayment = async (billId, paymentId) => {
    await persistBillUpdate(
      billId,
      (bill) => ({
        ...bill,
        pendingPayments: (bill.pendingPayments || []).map((p) =>
          p.id === paymentId ? { ...p, status: "settled" } : p
        ),
      }),
      "Payment marked as settled."
    );
  };

  const handleMarkBillSettled = async (billId) => {
    await persistBillUpdate(
      billId,
      (bill) => ({
        ...bill,
        status: "settled",
        pendingPayments: (bill.pendingPayments || []).map((p) => ({
          ...p,
          status: "settled",
        })),
      }),
      "Bill moved to History!"
    );
  };

  const handleDeleteBill = async (billId) => {
    try {
      await deleteSplit(billId);
      setBills((prev) => prev.filter((b) => b.id !== billId));
      if (selectedBillId === billId) setSelectedBillId(null);
      notify("Bill deleted.");
    } catch (error) {
      notify(error?.userMessage || "Unable to delete bill.", "error");
    }
  };

  const calculateWhoOwesWho = (bill) => {
    if (!bill.members || bill.members.length === 0) return [];
    const loggedSum = (bill.expenses || []).reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalToSplit = loggedSum > 0 ? loggedSum : Number(bill.totalAmount || 0);
    const perPersonShare = totalToSplit / bill.members.length;

    const netBalances = bill.members.map((member) => {
      const paid = (bill.expenses || [])
        .filter((e) => e.paidBy === member.name)
        .reduce((s, e) => s + Number(e.amount || 0), 0);
      return {
        name: member.name,
        net: Math.round((paid - perPersonShare) * 100) / 100,
      };
    });

    const creditors = netBalances
      .filter((p) => p.net > 0.01)
      .map((p) => ({ ...p }));
    const debtors = netBalances
      .filter((p) => p.net < -0.01)
      .map((p) => ({ name: p.name, owe: Math.abs(p.net) }));

    const settlements = [];
    let i = 0;
    let j = 0;
    while (i < debtors.length && j < creditors.length) {
      const amount = Math.round(Math.min(debtors[i].owe, creditors[j].net) * 100) / 100;
      if (amount > 0) {
        settlements.push({
          from: debtors[i].name,
          to: creditors[j].name,
          amount,
        });
      }
      debtors[i].owe -= amount;
      creditors[j].net -= amount;
      if (debtors[i].owe <= 0.01) i += 1;
      if (creditors[j].net <= 0.01) j += 1;
    }

    return settlements;
  };

  const getActiveBills = () => bills.filter((b) => b.status !== "settled");
  const getSettledBills = () => bills.filter((b) => b.status === "settled");
  const allPendingRequests = bills.flatMap((bill) =>
    (bill.pendingPayments || [])
      .filter((p) => p.status === "pending")
      .map((p) => ({ ...p, billId: bill.id, billName: bill.name }))
  );

  const copyMessage = (msg) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(msg).catch(() => {});
    }
    notify("Reminder message copied to clipboard!");
  };

  return (
    <div className="min-h-full bg-[#f5efe6]">
      {/* Header */}
      <div className="bg-[#f8f4ee] border-b border-[#d9c7b0]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#5a1a1a]">
              👥 Divido
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Split bills and settle balances with friends & groups
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setViewMode("active")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                viewMode === "active"
                  ? "bg-[#5a1a1a] text-white"
                  : "bg-[#efe7dc] text-gray-800 hover:bg-[#e4d6c4]"
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setViewMode("paymentRequests")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition relative cursor-pointer ${
                viewMode === "paymentRequests"
                  ? "bg-[#5a1a1a] text-white"
                  : "bg-[#efe7dc] text-gray-800 hover:bg-[#e4d6c4]"
              }`}
            >
              Requests
              {allPendingRequests.length > 0 && (
                <span className="ml-2 px-1.5 py-0.5 bg-red-500 text-white text-xs font-bold rounded-full">
                  {allPendingRequests.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setViewMode("history")}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                viewMode === "history"
                  ? "bg-[#5a1a1a] text-white"
                  : "bg-[#efe7dc] text-gray-800 hover:bg-[#e4d6c4]"
              }`}
            >
              History
            </button>
          </div>
        </div>
      </div>

      {banner.text && (
        <div className="max-w-6xl mx-auto px-6 pt-4">
          <div
            className={`p-3 rounded-xl text-sm font-medium border ${
              banner.type === "error"
                ? "bg-red-50 border-red-200 text-red-700"
                : "bg-green-50 border-green-200 text-green-700"
            }`}
          >
            {banner.text}
          </div>
        </div>
      )}

      <div className="max-w-6xl mx-auto px-6 py-8">
        {loading ? (
          <p className="text-center text-gray-500 py-16">Loading Divido...</p>
        ) : (
          <>
            {viewMode === "active" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-[#5a1a1a]">Active Bills</h2>
                  <button
                    type="button"
                    onClick={() => setShowCreateBill(!showCreateBill)}
                    className="bg-[#5a1a1a] hover:bg-[#3a0a0a] text-white px-5 py-2 rounded-xl font-medium text-sm transition cursor-pointer"
                  >
                    {showCreateBill ? "Cancel" : "+ New Bill"}
                  </button>
                </div>

                {showCreateBill && (
                  <div className="bg-[#efe7dc] rounded-2xl shadow-xs p-6 mb-6 border border-[#d9c7b0]">
                    <h3 className="text-lg font-bold mb-4 text-[#5a1a1a]">
                      Create New Bill
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Bill Name
                        </label>
                        <input
                          type="text"
                          value={billForm.name}
                          onChange={(e) =>
                            setBillForm({ ...billForm, name: e.target.value })
                          }
                          placeholder="e.g., Dinner Party"
                          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Total Amount (₹)
                        </label>
                        <input
                          type="number"
                          value={billForm.totalAmount}
                          onChange={(e) =>
                            setBillForm({ ...billForm, totalAmount: e.target.value })
                          }
                          placeholder="5000"
                          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Description
                        </label>
                        <input
                          type="text"
                          value={billForm.description}
                          onChange={(e) =>
                            setBillForm({ ...billForm, description: e.target.value })
                          }
                          placeholder="Details about this bill"
                          className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex gap-3 mt-4">
                      <button
                        type="button"
                        onClick={handleCreateBill}
                        className="flex-1 bg-[#5a1a1a] hover:bg-[#471414] text-white py-2.5 rounded-xl font-medium text-sm transition cursor-pointer"
                      >
                        Create Bill
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowCreateBill(false);
                          setBillForm({ name: "", totalAmount: "", description: "" });
                        }}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-medium text-sm transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {getActiveBills().length === 0 ? (
                  <div className="text-center py-12 bg-[#f8f4ee] rounded-2xl border border-[#d9c7b0]">
                    <p className="text-gray-500 text-sm">
                      No active bills. Create one to start splitting!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {getActiveBills().map((bill) => {
                      const settlements = calculateWhoOwesWho(bill);
                      const isExpanded = selectedBillId === bill.id;
                      return (
                        <div
                          key={bill.id}
                          className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] overflow-hidden"
                        >
                          <div
                            className="bg-[#5a1a1a] p-5 cursor-pointer flex items-center justify-between gap-4"
                            onClick={() =>
                              setSelectedBillId(isExpanded ? null : bill.id)
                            }
                          >
                            <div>
                              <h3 className="text-xl font-bold text-white">{bill.name}</h3>
                              {bill.description && (
                                <p className="text-white/75 text-xs mt-1">
                                  {bill.description}
                                </p>
                              )}
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-white">
                                ₹{bill.totalAmount.toLocaleString()}
                              </p>
                              <p className="text-white/75 text-xs">
                                {bill.members.length} members • Click to{" "}
                                {isExpanded ? "collapse" : "manage"}
                              </p>
                            </div>
                          </div>

                          {isExpanded && (
                            <div className="p-6 space-y-6">
                              {/* Members */}
                              <div>
                                <div className="flex justify-between items-center mb-3">
                                  <h4 className="text-base font-bold text-gray-900">
                                    Members
                                  </h4>
                                  <button
                                    type="button"
                                    onClick={() => setShowAddMember(!showAddMember)}
                                    className="text-sm text-[#5a1a1a] hover:underline font-medium cursor-pointer"
                                  >
                                    + Add Member
                                  </button>
                                </div>

                                {showAddMember && (
                                  <div className="bg-[#efe7dc] p-4 rounded-xl mb-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                      <input
                                        type="text"
                                        value={memberForm.name}
                                        onChange={(e) =>
                                          setMemberForm({
                                            ...memberForm,
                                            name: e.target.value,
                                          })
                                        }
                                        placeholder="Name"
                                        className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                                      />
                                      <input
                                        type="tel"
                                        value={memberForm.phone}
                                        onChange={(e) =>
                                          setMemberForm({
                                            ...memberForm,
                                            phone: e.target.value,
                                          })
                                        }
                                        placeholder="Phone"
                                        className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                                      />
                                      <input
                                        type="email"
                                        value={memberForm.email}
                                        onChange={(e) =>
                                          setMemberForm({
                                            ...memberForm,
                                            email: e.target.value,
                                          })
                                        }
                                        placeholder="Email"
                                        className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                                      />
                                    </div>
                                    <div className="flex gap-2 mt-3">
                                      <button
                                        type="button"
                                        onClick={() => handleAddMember(bill.id)}
                                        className="flex-1 bg-[#5a1a1a] hover:bg-[#471414] text-white py-2 rounded-lg text-sm font-medium cursor-pointer"
                                      >
                                        Add
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setShowAddMember(false);
                                          setMemberForm({ name: "", phone: "", email: "" });
                                        }}
                                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2 rounded-lg text-sm font-medium cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                )}

                                <div className="flex flex-wrap gap-2">
                                  {bill.members.map((member) => (
                                    <div
                                      key={member.id || member.name}
                                      className="px-3.5 py-2 bg-[#efe7dc] rounded-xl text-sm"
                                    >
                                      <span className="font-medium text-gray-900">
                                        {member.name}
                                      </span>
                                      {member.phone && member.phone !== "self" && (
                                        <span className="text-xs text-gray-600 ml-2">
                                          ({member.phone})
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* Expenses */}
                              <div>
                                <h4 className="text-base font-bold text-gray-900 mb-3">
                                  Who Paid What
                                </h4>

                                <div className="bg-[#efe7dc] p-4 rounded-xl mb-3">
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
                                    <input
                                      type="text"
                                      value={expenseForm.description}
                                      onChange={(e) =>
                                        setExpenseForm({
                                          ...expenseForm,
                                          description: e.target.value,
                                        })
                                      }
                                      placeholder="e.g., Pizza"
                                      className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                                    />
                                    <input
                                      type="number"
                                      value={expenseForm.amount}
                                      onChange={(e) =>
                                        setExpenseForm({
                                          ...expenseForm,
                                          amount: e.target.value,
                                        })
                                      }
                                      placeholder="Amount"
                                      className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                                    />
                                    <select
                                      value={expenseForm.paidBy}
                                      onChange={(e) =>
                                        setExpenseForm({
                                          ...expenseForm,
                                          paidBy: e.target.value,
                                        })
                                      }
                                      className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm"
                                    >
                                      <option value="">Who paid?</option>
                                      {bill.members.map((m) => (
                                        <option key={m.id || m.name} value={m.name}>
                                          {m.name}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleAddExpense(bill.id)}
                                    className="w-full bg-[#5a1a1a] hover:bg-[#471414] text-white py-2 rounded-lg text-sm font-medium transition cursor-pointer"
                                  >
                                    + Log Payment Item
                                  </button>
                                </div>

                                {bill.expenses.length > 0 && (
                                  <div className="space-y-2">
                                    {bill.expenses.map((expense) => (
                                      <div
                                        key={expense.id}
                                        className="flex justify-between p-3 bg-white rounded-xl border border-[#e5d8c6] text-sm"
                                      >
                                        <div>
                                          <p className="font-medium text-gray-900">
                                            {expense.description}
                                          </p>
                                          <p className="text-xs text-gray-500">
                                            Paid by {expense.paidBy}
                                          </p>
                                        </div>
                                        <p className="font-bold text-gray-900">
                                          ₹{Number(expense.amount).toLocaleString()}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>

                              {/* Settlements */}
                              {settlements.length > 0 && (
                                <div>
                                  <h4 className="text-base font-bold text-gray-900 mb-3">
                                    Settlements (Who Owes Who)
                                  </h4>
                                  <div className="space-y-2">
                                    {settlements.map((settlement, idx) => (
                                      <div
                                        key={idx}
                                        className="flex flex-wrap items-center justify-between gap-2 p-3 bg-white rounded-xl border border-[#d9c7b0]"
                                      >
                                        <p className="text-sm font-medium text-gray-900">
                                          {settlement.from} → {settlement.to}{" "}
                                          <span className="font-bold text-[#5a1a1a]">
                                            ₹{settlement.amount.toLocaleString()}
                                          </span>
                                        </p>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleRequestPayment(bill, settlement)
                                          }
                                          className="px-3.5 py-1.5 bg-[#5a1a1a] hover:bg-[#471414] text-white rounded-lg text-xs font-medium transition cursor-pointer"
                                        >
                                          Create Request
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div className="flex flex-wrap gap-3 pt-2 border-t border-[#e0d2bf]">
                                <button
                                  type="button"
                                  onClick={() => handleMarkBillSettled(bill.id)}
                                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-xl text-xs font-medium cursor-pointer"
                                >
                                  ✓ Mark Bill Settled
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteBill(bill.id)}
                                  className="px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-xl text-xs font-medium cursor-pointer"
                                >
                                  Delete Bill
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {viewMode === "paymentRequests" && (
              <div>
                <h2 className="text-xl font-bold mb-6 text-[#5a1a1a]">
                  Payment Requests
                </h2>

                {allPendingRequests.length === 0 ? (
                  <div className="text-center py-12 bg-[#f8f4ee] rounded-2xl border border-[#d9c7b0]">
                    <p className="text-gray-500 text-sm">No pending payment requests</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {allPendingRequests.map((req) => (
                      <div
                        key={req.id}
                        className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-5 border-l-4 border-l-[#5a1a1a]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div>
                            <h3 className="text-base font-bold text-gray-900">
                              {req.billName}
                            </h3>
                            <p className="text-sm text-gray-700 mt-1">
                              {req.toMember} owes {req.fromMember} ₹
                              {Number(req.amount).toLocaleString()}
                            </p>
                            {req.toPhone && (
                              <p className="text-xs text-gray-600 mt-1">📱 {req.toPhone}</p>
                            )}
                            {req.toEmail && (
                              <p className="text-xs text-gray-600">📧 {req.toEmail}</p>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleSettlePayment(req.billId, req.id)}
                              className="px-4 py-2 bg-[#5a1a1a] hover:bg-[#471414] text-white rounded-xl text-xs font-medium cursor-pointer"
                            >
                              Mark Paid
                            </button>
                            <button
                              type="button"
                              onClick={() => copyMessage(req.message)}
                              className="px-4 py-2 bg-white border border-[#d9c7b0] text-[#5a1a1a] rounded-xl text-xs font-medium cursor-pointer"
                            >
                              📨 Copy Reminder
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {viewMode === "history" && (
              <div>
                <h2 className="text-xl font-bold mb-6 text-[#5a1a1a]">Bill History</h2>

                {getSettledBills().length === 0 ? (
                  <div className="text-center py-12 bg-[#f8f4ee] rounded-2xl border border-[#d9c7b0]">
                    <p className="text-gray-500 text-sm">No settled bills yet</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {getSettledBills().map((bill) => (
                      <div
                        key={bill.id}
                        className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-5 flex items-center justify-between"
                      >
                        <div>
                          <h3 className="text-base font-bold text-gray-900">
                            {bill.name}
                          </h3>
                          <p className="text-xs text-gray-600 mt-1">
                            {bill.members.length} members • {bill.expenses.length} expenses
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xl font-bold text-gray-900">
                            ₹{bill.totalAmount.toLocaleString()}
                          </p>
                          <span className="inline-block mt-1 px-3 py-0.5 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                            ✓ Settled
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
