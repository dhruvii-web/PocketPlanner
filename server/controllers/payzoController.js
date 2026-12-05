import PaymentConnection from "../models/PaymentConnection.js";
import PaymentTransaction from "../models/PaymentTransaction.js";
import crypto from "crypto";
import { getPublicAppUrl, sendSms } from "../services/smsService.js";

const supportedProviders = () => [
  {
    name: "stripe",
    available: Boolean(process.env.STRIPE_SECRET_KEY),
    useCase: "cards and payment collection",
  },
  {
    name: "plaid",
    available: Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET),
    useCase: "bank account linking and transactions",
  },
  {
    name: "razorpay",
    available: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    useCase: "UPI, cards, netbanking, and wallets",
  },
];

const supportedBanks = () => [
  { name: "State Bank of India", shortName: "SBI", available: true, category: "public" },
  { name: "HDFC Bank", shortName: "HDFC", available: true, category: "private" },
  { name: "ICICI Bank", shortName: "ICICI", available: true, category: "private" },
  { name: "Axis Bank", shortName: "AXIS", available: true, category: "private" },
  { name: "Kotak Mahindra Bank", shortName: "KOTAK", available: true, category: "private" },
  { name: "Punjab National Bank", shortName: "PNB", available: true, category: "public" },
  { name: "Bank of Baroda", shortName: "BOB", available: true, category: "public" },
  { name: "Canara Bank", shortName: "CANARA", available: true, category: "public" },
  { name: "Union Bank of India", shortName: "UNION", available: true, category: "public" },
  { name: "IndusInd Bank", shortName: "INDUSIND", available: true, category: "private" },
];

const buildInviteMessage = ({ inviterName, name, relation, phone, inviteUrl }) => {
  const safeName = name || "there";
  const relationText = relation ? ` as your ${relation}` : "";
  const sender = inviterName || "a Pocket Planner user";

  return `Pocket Planner connection request from ${sender}${relationText}. ${safeName}, your phone ${phone} was added for family finance sharing. Open this link to accept: ${inviteUrl}`;
};

export const getPaymentStatus = async (req, res) => {
  const [connections, pendingTransactions] = await Promise.all([
    PaymentConnection.countDocuments({ user: req.user._id }),
    PaymentTransaction.countDocuments({ user: req.user._id, status: "pending" }),
  ]);

  res.json({
    success: true,
    providers: supportedProviders(),
    banks: supportedBanks(),
    summary: {
      connections,
      pendingTransactions,
      canLinkBanks: Boolean(process.env.PLAID_CLIENT_ID && process.env.PLAID_SECRET),
      canAcceptCards: Boolean(process.env.STRIPE_SECRET_KEY || process.env.RAZORPAY_KEY_ID),
    },
  });
};

export const getConnections = async (req, res) => {
  const connections = await PaymentConnection.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: connections.length,
    connections,
  });
};

export const createConnection = async (req, res) => {
  const {
    provider = "sms",
    connectionType = "family",
    displayName,
    name = displayName,
    phone,
    relation = "parent",
    institutionName = "",
    last4 = "",
    externalId = "",
    metadata = {},
    status = "pending",
  } = req.body;

  if (!(displayName || name) || !phone) {
    return res.status(400).json({
      success: false,
      message: "Name and phone are required.",
    });
  }

  const finalDisplayName = (displayName || name).trim();
  const finalName = (name || displayName).trim();
  const inviteToken = crypto.randomUUID();
  const inviteUrl = `${getPublicAppUrl()}/api/payzo/invite/${inviteToken}/accept`;
  const inviteMessage = buildInviteMessage({
    inviterName: req.user?.fullName,
    name: finalName,
    relation,
    phone,
    inviteUrl,
  });

  let smsResult = {
    delivered: false,
    provider: "disabled",
    message: "SMS provider not configured",
  };

  try {
    smsResult = await sendSms({
      to: phone,
      body: inviteMessage,
    });
  } catch (error) {
    smsResult = {
      delivered: false,
      provider: "twilio",
      message: error.message,
    };
  }

  const connection = await PaymentConnection.create({
    user: req.user._id,
    provider,
    connectionType,
    displayName: finalDisplayName,
    name: finalName,
    phone: String(phone).trim(),
    relation,
    verified: false,
    permissionStatus: "sent",
    inviteToken,
    inviteMessage,
    smsStatus: smsResult.delivered ? "sent" : smsResult.provider === "disabled" ? "queued" : "failed",
    invitedAt: new Date(),
    institutionName,
    last4,
    externalId,
    metadata,
    status,
  });

  res.status(201).json({
    success: true,
    message: smsResult.delivered
      ? "Connection request sent by SMS."
      : "Connection request saved and queued.",
    connection,
    inviteUrl,
    smsResult,
  });
};

export const acceptConnectionInvite = async (req, res) => {
  const connection = await PaymentConnection.findOne({
    inviteToken: req.params.token,
  });

  if (!connection) {
    if (req.accepts("html")) {
      return res.status(404).send("<h2>Invite not found or expired.</h2>");
    }
    return res.status(404).json({
      success: false,
      message: "Invite not found.",
    });
  }

  connection.verified = true;
  connection.status = "connected";
  connection.permissionStatus = "approved";
  connection.acceptedAt = new Date();
  connection.smsStatus = connection.smsStatus === "failed" ? "failed" : "sent";
  await connection.save();

  if (req.accepts("html")) {
    return res.send(
      `<!doctype html><html><body style="font-family:sans-serif;background:#f5efe6;color:#5a1a1a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#fff;padding:32px;border-radius:16px;max-width:420px;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.08)"><h1>Connection Approved</h1><p>${connection.displayName} (${connection.relation}) is now connected on Pocket Planner.</p></div></body></html>`
    );
  }

  res.json({
    success: true,
    message: "Connection accepted.",
    connection,
  });
};

export const approveConnection = async (req, res) => {
  const connection = await PaymentConnection.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!connection) {
    return res.status(404).json({
      success: false,
      message: "Payment connection not found.",
    });
  }

  connection.verified = true;
  connection.status = "connected";
  connection.permissionStatus = "approved";
  connection.acceptedAt = new Date();
  await connection.save();

  res.json({
    success: true,
    message: "Connection verified.",
    connection,
  });
};

export const resendConnectionInvite = async (req, res) => {
  const connection = await PaymentConnection.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!connection) {
    return res.status(404).json({
      success: false,
      message: "Payment connection not found.",
    });
  }

  const inviteUrl = `${getPublicAppUrl()}/api/payzo/invite/${connection.inviteToken}/accept`;
  const inviteMessage = buildInviteMessage({
    inviterName: req.user?.fullName,
    name: connection.name || connection.displayName,
    relation: connection.relation,
    phone: connection.phone,
    inviteUrl,
  });

  const smsResult = await sendSms({
    to: connection.phone,
    body: inviteMessage,
  });

  connection.inviteMessage = inviteMessage;
  connection.smsStatus = smsResult.delivered ? "sent" : "queued";
  connection.invitedAt = new Date();
  await connection.save();

  res.json({
    success: true,
    message: "Invitation resent.",
    inviteUrl,
    smsResult,
    connection,
  });
};

export const deleteConnection = async (req, res) => {
  const connection = await PaymentConnection.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!connection) {
    return res.status(404).json({
      success: false,
      message: "Payment connection not found.",
    });
  }

  await PaymentTransaction.updateMany(
    { user: req.user._id, connection: connection._id },
    { $set: { connection: null } }
  );

  res.json({
    success: true,
    message: "Payment connection removed.",
  });
};

export const getTransactions = async (req, res) => {
  const transactions = await PaymentTransaction.find({ user: req.user._id })
    .populate("connection", "provider connectionType displayName institutionName last4 status")
    .sort({ createdAt: -1 });

  res.json({
    success: true,
    count: transactions.length,
    transactions,
  });
};

export const createTransaction = async (req, res) => {
  const {
    connectionId = null,
    connectionName = "",
    provider = "payzo",
    amount,
    currency = "INR",
    direction = "debit",
    description = "",
    permissionLevel = "full",
    sender = "You",
    receiver = connectionName,
    type = "send",
    status = "completed",
    externalId = "",
    metadata = {},
    timestamp,
  } = req.body;

  const numericAmount = Number(amount);

  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({
      success: false,
      message: "A positive amount is required.",
    });
  }

  const transaction = await PaymentTransaction.create({
    user: req.user._id,
    connection: connectionId || null,
    connectionId: connectionId ? String(connectionId) : "",
    connectionName,
    provider,
    amount: numericAmount,
    currency,
    direction,
    description,
    permissionLevel,
    sender,
    receiver,
    type,
    status,
    externalId,
    metadata,
    timestamp: timestamp || new Date(),
  });

  res.status(201).json({
    success: true,
    message: "Payment transaction saved.",
    transaction,
  });
};

export const updateTransactionStatus = async (req, res) => {
  const transaction = await PaymentTransaction.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!transaction) {
    return res.status(404).json({
      success: false,
      message: "Transaction not found.",
    });
  }

  if (req.body.status) {
    transaction.status = req.body.status;
  }
  await transaction.save();

  res.json({
    success: true,
    message: "Transaction updated.",
    transaction,
  });
};
