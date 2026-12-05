import { useEffect, useState } from "react";
import {
  approveConnection as apiApproveConnection,
  createConnection as apiCreateConnection,
  createTransaction as apiCreateTransaction,
  deleteConnection as apiDeleteConnection,
  getConnections as apiGetConnections,
  getTransactions as apiGetTransactions,
  resendConnectionInvite as apiResendInvite,
} from "../services/payzoService";

export default function PayzoPage() {
  const [connections, setConnections] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddConnection, setShowAddConnection] = useState(false);
  const [showSendMoney, setShowSendMoney] = useState(false);
  const [selectedConnection, setSelectedConnection] = useState(null);
  const [viewMode, setViewMode] = useState("overview");
  const [banner, setBanner] = useState({ type: "", text: "" });

  const [connectionForm, setConnectionForm] = useState({
    name: "",
    phone: "",
    relation: "parent",
  });

  const [transferForm, setTransferForm] = useState({
    amount: "",
    description: "",
    permissionLevel: "amount",
  });

  const notify = (text, type = "success") => {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 4000);
  };

  useEffect(() => {
    let active = true;
    const loadPayzo = async () => {
      try {
        setLoading(true);
        const [serverConnections, serverTransactions] = await Promise.all([
          apiGetConnections(),
          apiGetTransactions(),
        ]);
        if (!active) return;
        setConnections(serverConnections);
        setTransactions(serverTransactions);
      } catch (error) {
        if (active) {
          notify(error?.userMessage || "Unable to load Payzo data.", "error");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    loadPayzo();
    return () => {
      active = false;
    };
  }, []);

  const handleAddConnection = async () => {
    if (!connectionForm.name.trim() || !connectionForm.phone.trim()) {
      notify("Please enter both name and phone number.", "error");
      return;
    }

    try {
      const { connection, smsResult, inviteUrl } = await apiCreateConnection({
        displayName: connectionForm.name.trim(),
        name: connectionForm.name.trim(),
        phone: connectionForm.phone.trim(),
        relation: connectionForm.relation,
        provider: "sms",
        connectionType: "family",
        status: "pending",
      });

      const newConnection = {
        ...connection,
        inviteUrl,
        verified: Boolean(connection.verified),
      };

      setConnections((prev) => [
        newConnection,
        ...prev.filter((c) => String(c.id) !== String(newConnection.id)),
      ]);
      setConnectionForm({ name: "", phone: "", relation: "parent" });
      setShowAddConnection(false);
      notify(
        smsResult?.delivered
          ? `SMS invite sent to ${newConnection.name}.`
          : `Connection saved for ${newConnection.name}. Use Verify or Copy Invite Link since SMS isn't configured.`
      );
    } catch (error) {
      notify(error?.userMessage || "Unable to create connection.", "error");
    }
  };

  const handleApproveConnection = async (connectionId) => {
    try {
      const updated = await apiApproveConnection(connectionId);
      setConnections((prev) =>
        prev.map((c) => (String(c.id) === String(connectionId) ? updated : c))
      );
      notify(`${updated.name || updated.displayName} is now verified!`);
    } catch (error) {
      notify(error?.userMessage || "Unable to verify connection.", "error");
    }
  };

  const handleResendInvite = async (conn) => {
    try {
      const data = await apiResendInvite(conn.id);
      if (data.inviteUrl && navigator.clipboard) {
        navigator.clipboard.writeText(data.inviteUrl).catch(() => {});
      }
      notify(
        data.smsResult?.delivered
          ? `Invite resent to ${conn.name}.`
          : `Invite link copied to clipboard for ${conn.name}.`
      );
    } catch (error) {
      notify(error?.userMessage || "Unable to resend invite.", "error");
    }
  };

  const handleDeleteConnection = async (id) => {
    try {
      await apiDeleteConnection(id);
      setConnections((prev) => prev.filter((c) => String(c.id) !== String(id)));
      notify("Connection removed.");
    } catch (error) {
      notify(error?.userMessage || "Unable to remove connection.", "error");
    }
  };

  const handleSendMoney = async () => {
    const amount = parseFloat(transferForm.amount);
    if (!selectedConnection || !Number.isFinite(amount) || amount <= 0) {
      notify("Select a verified connection and enter a positive amount.", "error");
      return;
    }

    const txnType = selectedConnection.relation === "child" ? "send" : "request";

    try {
      const { transaction } = await apiCreateTransaction({
        provider: "payzo",
        connectionId: selectedConnection.id,
        connectionName: selectedConnection.name || selectedConnection.displayName,
        amount,
        description: transferForm.description.trim(),
        permissionLevel: transferForm.permissionLevel,
        timestamp: new Date().toISOString(),
        sender: "You",
        receiver: selectedConnection.name || selectedConnection.displayName,
        type: txnType,
        direction: txnType === "send" ? "debit" : "request",
        status: "completed",
      });

      setTransactions((prev) => [transaction, ...prev]);
      setTransferForm({
        amount: "",
        description: "",
        permissionLevel: "amount",
      });
      setSelectedConnection(null);
      setShowSendMoney(false);
      notify(
        txnType === "send"
          ? `Sent ₹${amount.toLocaleString()} to ${transaction.connectionName}!`
          : `Requested ₹${amount.toLocaleString()} from ${transaction.connectionName}!`
      );
    } catch (error) {
      notify(error?.userMessage || "Unable to process Payzo transaction.", "error");
    }
  };

  const getTotalSent = () =>
    transactions
      .filter((t) => t.type === "send")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const getTotalRequested = () =>
    transactions
      .filter((t) => t.type === "request")
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const verifiedConnections = connections.filter((c) => c.verified);
  const sortedTransactions = [...transactions].sort(
    (a, b) => new Date(b.timestamp) - new Date(a.timestamp)
  );

  return (
    <div className="min-h-full bg-[#f5efe6]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#5a1a1a]">
              💳 Payzo
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Manage family payment connections and controlled transfers
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { key: "overview", label: "Overview" },
              { key: "connections", label: `Connections (${connections.length})` },
              { key: "transactions", label: "History" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setViewMode(tab.key)}
                className={`px-4 py-2 rounded-xl text-sm font-medium transition cursor-pointer ${
                  viewMode === tab.key
                    ? "bg-[#5a1a1a] text-white"
                    : "bg-[#f5efe6] text-gray-800 hover:bg-[#e7dac7]"
                }`}
              >
                {tab.label}
              </button>
            ))}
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
          <p className="text-center text-gray-500 py-16">Loading Payzo...</p>
        ) : (
          <>
            {viewMode === "overview" && (
              <div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-6">
                    <p className="text-gray-600 text-sm font-medium">Family Members</p>
                    <p className="text-3xl font-bold text-[#5a1a1a] mt-2">
                      {connections.length}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      {verifiedConnections.length} verified
                    </p>
                  </div>

                  <div className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-6">
                    <p className="text-gray-600 text-sm font-medium">Sent to Children</p>
                    <p className="text-3xl font-bold text-green-700 mt-2">
                      ₹{getTotalSent().toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      {transactions.filter((t) => t.type === "send").length} transfers
                    </p>
                  </div>

                  <div className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-6">
                    <p className="text-gray-600 text-sm font-medium">
                      Requested / Received from Parents
                    </p>
                    <p className="text-3xl font-bold text-purple-700 mt-2">
                      ₹{getTotalRequested().toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      {transactions.filter((t) => t.type === "request").length} requests
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddConnection(true);
                      setViewMode("connections");
                    }}
                    className="bg-[#5a1a1a] hover:bg-[#471414] text-white rounded-2xl p-6 text-center font-medium transition cursor-pointer"
                  >
                    👨‍👩‍👧‍👦 Add Family Member
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedConnection(verifiedConnections[0] || null);
                      setShowSendMoney(true);
                    }}
                    className="bg-[#5a1a1a] hover:bg-[#471414] text-white rounded-2xl p-6 text-center font-medium transition cursor-pointer"
                  >
                    💸 Send / Request Money
                  </button>
                </div>
              </div>
            )}

            {viewMode === "connections" && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-xl font-bold text-[#5a1a1a]">Family Connections</h2>
                  <button
                    type="button"
                    onClick={() => setShowAddConnection(!showAddConnection)}
                    className="bg-[#5a1a1a] hover:bg-[#471414] text-white px-5 py-2 rounded-xl font-medium text-sm transition cursor-pointer"
                  >
                    {showAddConnection ? "Cancel" : "+ Add Member"}
                  </button>
                </div>

                {showAddConnection && (
                  <div className="bg-white rounded-2xl shadow-xs p-6 mb-6 border border-[#d9c7b0]">
                    <h3 className="text-lg font-bold mb-4 text-[#5a1a1a]">
                      Add Family Member
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Name
                        </label>
                        <input
                          type="text"
                          value={connectionForm.name}
                          onChange={(e) =>
                            setConnectionForm({ ...connectionForm, name: e.target.value })
                          }
                          placeholder="e.g., Mom"
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Phone
                        </label>
                        <input
                          type="tel"
                          value={connectionForm.phone}
                          onChange={(e) =>
                            setConnectionForm({ ...connectionForm, phone: e.target.value })
                          }
                          placeholder="9876543210"
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                          Relation
                        </label>
                        <select
                          value={connectionForm.relation}
                          onChange={(e) =>
                            setConnectionForm({
                              ...connectionForm,
                              relation: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                        >
                          <option value="parent">Parent</option>
                          <option value="child">Child</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-4">
                      <button
                        type="button"
                        onClick={handleAddConnection}
                        className="flex-1 bg-[#5a1a1a] hover:bg-[#4a1515] text-white py-2.5 rounded-xl font-medium text-sm transition cursor-pointer"
                      >
                        Send Invite & Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowAddConnection(false);
                          setConnectionForm({ name: "", phone: "", relation: "parent" });
                        }}
                        className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-medium text-sm transition cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {connections.length === 0 ? (
                  <div className="text-center py-12 bg-white rounded-2xl border border-[#e8dccb]">
                    <p className="text-gray-500 text-sm">
                      No family connections yet. Add a parent or child to get started!
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {connections.map((conn) => (
                      <div
                        key={conn.id}
                        className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-6"
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h3 className="text-lg font-bold text-gray-900">
                              {conn.name || conn.displayName}
                            </h3>
                            <p className="text-xs text-gray-600 capitalize">
                              {conn.relation}
                            </p>
                          </div>
                          {conn.verified ? (
                            <span className="px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
                              ✓ Verified
                            </span>
                          ) : (
                            <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-semibold rounded-full">
                              Pending Invite
                            </span>
                          )}
                        </div>

                        <p className="text-sm text-gray-600 mb-4">📱 {conn.phone}</p>

                        {conn.verified ? (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedConnection(conn);
                                setShowSendMoney(true);
                              }}
                              className="bg-green-100 hover:bg-green-200 text-green-800 py-2 rounded-xl text-xs font-medium transition cursor-pointer"
                            >
                              💸 {conn.relation === "child" ? "Send Money" : "Request Money"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteConnection(conn.id)}
                              className="bg-red-100 hover:bg-red-200 text-red-700 py-2 rounded-xl text-xs font-medium transition cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleApproveConnection(conn.id)}
                              className="flex-1 bg-[#5a1a1a] hover:bg-[#471414] text-white py-2 px-3 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              ✓ Verify Now
                            </button>
                            <button
                              type="button"
                              onClick={() => handleResendInvite(conn)}
                              className="bg-white border border-[#d9c7b0] hover:bg-gray-50 text-[#5a1a1a] py-2 px-3 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              Copy / Resend Invite
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteConnection(conn.id)}
                              className="bg-red-100 hover:bg-red-200 text-red-700 py-2 px-3 rounded-xl text-xs font-medium cursor-pointer"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {viewMode === "transactions" && (
              <div>
                <h2 className="text-xl font-bold mb-6 text-[#5a1a1a]">
                  Transaction History
                </h2>

                {sortedTransactions.length === 0 ? (
                  <div className="text-center py-12 bg-[#f8f4ee] rounded-2xl border border-[#d9c7b0]">
                    <p className="text-gray-500 text-sm">
                      No transactions yet. Send or request money to get started!
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {sortedTransactions.map((txn) => (
                      <div
                        key={txn.id}
                        className="bg-[#f8f4ee] rounded-2xl shadow-xs border border-[#d9c7b0] p-5 border-l-4 border-l-[#5a1a1a]"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                              <h3 className="text-base font-bold text-gray-900">
                                {txn.type === "send"
                                  ? `📤 Sent to ${txn.connectionName}`
                                  : `📥 Requested from ${txn.connectionName}`}
                              </h3>
                              <span
                                className={`px-2 py-0.5 text-xs font-semibold rounded-full ${
                                  txn.status === "completed"
                                    ? "bg-green-100 text-green-800"
                                    : "bg-yellow-100 text-yellow-800"
                                }`}
                              >
                                {txn.status}
                              </span>
                            </div>

                            {txn.description && (
                              <p className="text-sm text-gray-600 mb-1.5">
                                &ldquo;{txn.description}&rdquo;
                              </p>
                            )}

                            <p className="text-xs text-gray-500">
                              {new Date(txn.timestamp).toLocaleDateString()} at{" "}
                              {new Date(txn.timestamp).toLocaleTimeString()}
                            </p>
                          </div>

                          <div className="text-right">
                            <p className="text-xl font-bold text-gray-900">
                              ₹{Number(txn.amount).toLocaleString()}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {txn.permissionLevel === "private" && "🔒 Private"}
                              {txn.permissionLevel === "amount" && "💰 Amount Only"}
                              {txn.permissionLevel === "full" && "👀 Full Details"}
                            </p>
                          </div>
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

      {/* Send Money Modal */}
      {showSendMoney && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[#f8f4ee] rounded-2xl shadow-xl border border-[#d9c7b0] max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4 text-[#5a1a1a]">
              Send / Request Money
            </h2>

            {verifiedConnections.length === 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-gray-600">
                  You don&apos;t have any verified family connections yet. Add and verify a member first.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowSendMoney(false);
                      setViewMode("connections");
                      setShowAddConnection(true);
                    }}
                    className="flex-1 bg-[#5a1a1a] text-white py-2 rounded-xl text-sm font-medium cursor-pointer"
                  >
                    Go to Connections
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSendMoney(false)}
                    className="px-4 py-2 bg-gray-200 text-gray-800 rounded-xl text-sm font-medium cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Recipient
                  </label>
                  <select
                    value={selectedConnection?.id || ""}
                    onChange={(e) => {
                      const conn = verifiedConnections.find(
                        (c) => String(c.id) === String(e.target.value)
                      );
                      setSelectedConnection(conn || null);
                    }}
                    className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                  >
                    <option value="">Choose a connection...</option>
                    {verifiedConnections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name || c.displayName} ({c.relation})
                      </option>
                    ))}
                  </select>
                </div>

                {selectedConnection && (
                  <>
                    <div className="mb-4">
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Amount (₹)
                      </label>
                      <input
                        type="number"
                        value={transferForm.amount}
                        onChange={(e) =>
                          setTransferForm({ ...transferForm, amount: e.target.value })
                        }
                        placeholder="1000"
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                      />
                    </div>

                    <div className="mb-4">
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Description (Optional)
                      </label>
                      <input
                        type="text"
                        value={transferForm.description}
                        onChange={(e) =>
                          setTransferForm({ ...transferForm, description: e.target.value })
                        }
                        placeholder="e.g., Monthly allowance"
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                      />
                    </div>

                    <div className="mb-6">
                      <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                        Transaction Visibility
                      </label>
                      <select
                        value={transferForm.permissionLevel}
                        onChange={(e) =>
                          setTransferForm({
                            ...transferForm,
                            permissionLevel: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                      >
                        <option value="private">🔒 Private (Parent cannot view)</option>
                        <option value="amount">💰 Share Amount Only</option>
                        <option value="full">👀 Share Full Details</option>
                      </select>
                    </div>
                  </>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleSendMoney}
                    disabled={!selectedConnection}
                    className="flex-1 bg-[#5a1a1a] hover:bg-[#471414] text-white py-2.5 rounded-xl font-medium text-sm disabled:opacity-50 cursor-pointer"
                  >
                    {selectedConnection?.relation === "child" ? "Send Money" : "Request Money"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowSendMoney(false);
                      setSelectedConnection(null);
                    }}
                    className="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-800 py-2.5 rounded-xl font-medium text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
