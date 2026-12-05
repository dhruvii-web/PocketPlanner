import Trip from "../models/Trip.js";
import crypto from "crypto";
import TripInvite from "../models/TripInvite.js";
import TripMessage from "../models/TripMessage.js";
import { getPublicAppUrl, sendSms } from "../services/smsService.js";
import { generatePocketGuideReply } from "../services/pocketGuideService.js";

const parseInvitees = (invitees) => {
  if (!Array.isArray(invitees)) {
    return [];
  }

  return invitees
    .map((invitee) => ({
      name: invitee?.name?.trim?.() || "",
      phone: invitee?.phone?.trim?.() || "",
      role: invitee?.role?.trim?.() || "member",
    }))
    .filter((invitee) => invitee.name && invitee.phone);
};

const createInviteMessage = ({ inviterName, trip, invitee, inviteUrl }) => {
  const sender = inviterName || "a Pocket Planner user";
  return `Pocket Planner trip invite from ${sender}: ${trip.name} to ${trip.destination}. ${invitee.name}, you were invited to join the group plan. Open this link to accept: ${inviteUrl}`;
};

export const getTrips = async (req, res) => {
  const trips = await Trip.find({ user: req.user._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: trips.length,
    trips,
  });
};

export const createTrip = async (req, res) => {
  const name = (req.body.name || "").trim();
  const destination = (req.body.destination || "").trim();

  if (!name || !destination) {
    return res.status(400).json({
      success: false,
      message: "Trip name and destination are required.",
    });
  }

  const invitees = parseInvitees(req.body.invitees);
  const inviteToken = crypto.randomUUID();

  const trip = await Trip.create({
    user: req.user._id,
    name,
    destination,
    budget: Math.max(0, Number(req.body.budget) || 0),
    days: Math.max(1, Number(req.body.days) || 1),
    travellers: Math.max(1, Number(req.body.travellers) || 1),
    startDate: req.body.startDate || "",
    groupName: req.body.groupName || name,
    isGroupTrip: Boolean(req.body.isGroupTrip || invitees.length > 0),
    inviteToken,
    participants: Array.isArray(req.body.participants) ? req.body.participants : [],
    invites: invitees,
    itinerary: Array.isArray(req.body.itinerary) ? req.body.itinerary : [],
    checklist: req.body.checklist || undefined,
    status: req.body.status || "Planning",
    chatEnabled: true,
  });

  const createdInvites = [];

  for (const invitee of invitees) {
    const tripInviteToken = crypto.randomUUID();
    const inviteUrl = `${getPublicAppUrl()}/api/trips/invites/${tripInviteToken}/accept`;
    const inviteMessage = createInviteMessage({
      inviterName: req.user?.fullName,
      trip,
      invitee,
      inviteUrl,
    });

    let smsStatus = "queued";

    try {
      const smsResult = await sendSms({
        to: invitee.phone,
        body: inviteMessage,
      });
      smsStatus = smsResult.delivered ? "sent" : "queued";
    } catch (_error) {
      smsStatus = "failed";
    }

    const tripInvite = await TripInvite.create({
      trip: trip._id,
      inviter: req.user._id,
      name: invitee.name,
      phone: invitee.phone,
      role: invitee.role,
      inviteToken: tripInviteToken,
      status: smsStatus === "failed" ? "failed" : "sent",
      smsStatus,
      inviteMessage,
    });

    createdInvites.push(tripInvite);
  }

  res.status(201).json({
    success: true,
    message: "Trip created successfully.",
    trip,
    invites: createdInvites,
  });
};

export const updateTrip = async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found.",
    });
  }

  const allowed = [
    "name",
    "destination",
    "budget",
    "days",
    "travellers",
    "startDate",
    "groupName",
    "status",
    "checklist",
    "itinerary",
  ];

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      if (field === "budget") {
        trip.budget = Math.max(0, Number(req.body.budget) || 0);
      } else if (field === "days") {
        trip.days = Math.max(1, Number(req.body.days) || 1);
      } else if (field === "travellers") {
        trip.travellers = Math.max(1, Number(req.body.travellers) || 1);
      } else {
        trip[field] = req.body[field];
      }
    }
  }

  await trip.save();

  res.json({
    success: true,
    message: "Trip updated successfully.",
    trip,
  });
};

export const deleteTrip = async (req, res) => {
  const trip = await Trip.findOneAndDelete({ _id: req.params.id, user: req.user._id });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found.",
    });
  }

  await Promise.all([
    TripInvite.deleteMany({ trip: trip._id }),
    TripMessage.deleteMany({ trip: trip._id }),
  ]);

  res.json({
    success: true,
    message: "Trip deleted successfully.",
  });
};

export const inviteTripMembers = async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found.",
    });
  }

  const invitees = parseInvitees(req.body.invitees);
  const createdInvites = [];

  for (const invitee of invitees) {
    const tripInviteToken = crypto.randomUUID();
    const inviteUrl = `${getPublicAppUrl()}/api/trips/invites/${tripInviteToken}/accept`;
    const inviteMessage = createInviteMessage({
      inviterName: req.user?.fullName,
      trip,
      invitee,
      inviteUrl,
    });

    let smsStatus = "queued";

    try {
      const smsResult = await sendSms({
        to: invitee.phone,
        body: inviteMessage,
      });
      smsStatus = smsResult.delivered ? "sent" : "queued";
    } catch (_error) {
      smsStatus = "failed";
    }

    const tripInvite = await TripInvite.create({
      trip: trip._id,
      inviter: req.user._id,
      name: invitee.name,
      phone: invitee.phone,
      role: invitee.role,
      inviteToken: tripInviteToken,
      status: smsStatus === "failed" ? "failed" : "sent",
      smsStatus,
      inviteMessage,
    });

    createdInvites.push(tripInvite);
  }

  res.json({
    success: true,
    message: "Trip invites processed.",
    invites: createdInvites,
  });
};

export const acceptTripInvite = async (req, res) => {
  const tripInvite = await TripInvite.findOne({ inviteToken: req.params.token });

  if (!tripInvite) {
    if (req.accepts("html")) {
      return res.status(404).send("<h2>Trip invite not found.</h2>");
    }
    return res.status(404).json({
      success: false,
      message: "Trip invite not found.",
    });
  }

  tripInvite.status = "accepted";
  tripInvite.acceptedAt = new Date();
  await tripInvite.save();

  await Trip.findByIdAndUpdate(tripInvite.trip, {
    $addToSet: {
      participants: {
        name: tripInvite.name,
        phone: tripInvite.phone,
        role: tripInvite.role,
        acceptedAt: tripInvite.acceptedAt,
      },
    },
  });

  if (req.accepts("html")) {
    return res.send(
      `<!doctype html><html><body style="font-family:sans-serif;background:#f5efe6;color:#5a1a1a;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0"><div style="background:#fff;padding:32px;border-radius:16px;max-width:420px;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.08)"><h1>Trip Invite Accepted</h1><p>${tripInvite.name}, you have joined the trip on Pocket Planner!</p></div></body></html>`
    );
  }

  res.json({
    success: true,
    message: "Trip invite accepted.",
    tripInvite,
  });
};

export const getTripMessages = async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found.",
    });
  }

  const messages = await TripMessage.find({ trip: trip._id }).sort({ createdAt: 1 });

  res.json({
    success: true,
    count: messages.length,
    messages,
  });
};

export const addTripMessage = async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found.",
    });
  }

  const { senderName, content, senderPhone = "", messageType = "text" } = req.body;

  if (!senderName || !content) {
    return res.status(400).json({
      success: false,
      message: "senderName and content are required.",
    });
  }

  const message = await TripMessage.create({
    trip: trip._id,
    senderUser: req.user._id,
    senderName,
    senderPhone,
    content,
    messageType,
  });

  res.status(201).json({
    success: true,
    message,
  });
};

export const generateTripGuide = async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });

  if (!trip) {
    return res.status(404).json({
      success: false,
      message: "Trip not found.",
    });
  }

  const { prompt = "Help me plan this trip." } = req.body;

  const messages = await TripMessage.find({ trip: trip._id }).sort({ createdAt: -1 }).limit(12);

  const response = await generatePocketGuideReply({
    trip,
    messages: messages.reverse(),
    prompt,
  });

  const savedAiMessage = await TripMessage.create({
    trip: trip._id,
    senderUser: req.user._id,
    senderName: "PocketGuide",
    content: response,
    messageType: "ai",
  });

  res.json({
    success: true,
    response,
    message: savedAiMessage,
  });
};
