import { useEffect, useState } from "react";
import FormattedText from "../components/FormattedText";
import {
  askPocketGuide as apiAskPocketGuide,
  createTrip as apiCreateTrip,
  deleteTrip as apiDeleteTrip,
  getTripMessages as apiGetTripMessages,
  getTrips as apiGetTrips,
  sendTripMessage as apiSendTripMessage,
  updateTrip as apiUpdateTrip,
} from "../services/tripService";
import {
  CURRENCIES,
  CURRENCY_RATES,
  convertCurrency,
} from "../services/currencyService";

const CHECKLIST_ITEMS = [
  { key: "passport", label: "Passport / ID" },
  { key: "visa", label: "Visa / Permits" },
  { key: "insurance", label: "Travel Insurance" },
  { key: "flights", label: "Flights / Transit" },
  { key: "hotels", label: "Hotels / Stays" },
];

export default function IteneraPage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [tripMessages, setTripMessages] = useState([]);
  const [chatMessage, setChatMessage] = useState("");
  const [guidePrompt, setGuidePrompt] = useState("");
  const [askingGuide, setAskingGuide] = useState(false);
  const [banner, setBanner] = useState({ type: "", text: "" });

  // Interactive Currency Converter state
  const [convAmount, setConvAmount] = useState("100000");
  const [convFrom, setConvFrom] = useState("INR");
  const [convTo, setConvTo] = useState("USD");

  const [tripData, setTripData] = useState({
    name: "",
    destination: "",
    budget: "",
    days: "",
    travellers: "1",
    groupName: "",
    invitees: "",
  });

  const notify = (text, type = "success") => {
    setBanner({ type, text });
    setTimeout(() => setBanner({ type: "", text: "" }), 3500);
  };

  useEffect(() => {
    let active = true;
    const loadTrips = async () => {
      try {
        setLoading(true);
        const serverTrips = await apiGetTrips();
        if (!active) return;
        setTrips(serverTrips);
        if (serverTrips.length > 0) {
          setSelectedTrip(serverTrips[0]);
          setConvAmount(String(serverTrips[0].budget || 100000));
        }
      } catch (error) {
        if (active) notify(error?.userMessage || "Unable to load trips.", "error");
      } finally {
        if (active) setLoading(false);
      }
    };
    loadTrips();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadMessages = async () => {
      if (!selectedTrip?.id) {
        setTripMessages([]);
        return;
      }

      try {
        const serverMessages = await apiGetTripMessages(selectedTrip.id);
        if (active) setTripMessages(serverMessages);
      } catch (error) {
        console.warn("Trip chat load skipped:", error.message);
      }
    };

    loadMessages();
    return () => {
      active = false;
    };
  }, [selectedTrip?.id]);

  const parseInvitees = (value) => {
    if (!value) return [];
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .map((item) => {
        const [namePart, phonePart] = item.split(":").map((part) => part.trim());
        if (!namePart || !phonePart) return null;
        return { name: namePart, phone: phonePart, role: "member" };
      })
      .filter(Boolean);
  };

  const handleCreateTrip = async () => {
    if (!tripData.name.trim() || !tripData.destination.trim()) {
      notify("Trip name and destination are required.", "error");
      return;
    }

    const invitees = parseInvitees(tripData.invitees);

    try {
      const { trip } = await apiCreateTrip({
        name: tripData.name.trim(),
        destination: tripData.destination.trim(),
        budget: Number(tripData.budget) || 0,
        days: Math.max(1, Number(tripData.days) || 1),
        travellers: Math.max(1, Number(tripData.travellers) || 1),
        groupName: tripData.groupName.trim(),
        invitees,
        isGroupTrip: invitees.length > 0,
        participants: [],
      });

      const newTrip = { ...trip, id: trip.id };
      setTrips((prev) => [newTrip, ...prev]);
      setSelectedTrip(newTrip);
      setConvAmount(String(newTrip.budget || 100000));
      setTripMessages([]);
      setTripData({
        name: "",
        destination: "",
        budget: "",
        days: "",
        travellers: "1",
        groupName: "",
        invitees: "",
      });
      setShowForm(false);
      notify("Trip created!");
    } catch (error) {
      notify(error?.userMessage || "Unable to create trip.", "error");
    }
  };

  const handleDeleteTrip = async (e, tripId) => {
    e.stopPropagation();
    try {
      await apiDeleteTrip(tripId);
      const remaining = trips.filter((t) => t.id !== tripId);
      setTrips(remaining);
      if (selectedTrip?.id === tripId) {
        setSelectedTrip(remaining[0] || null);
      }
      notify("Trip deleted.");
    } catch (error) {
      notify(error?.userMessage || "Unable to delete trip.", "error");
    }
  };

  const handleToggleChecklist = async (key) => {
    if (!selectedTrip) return;
    const nextChecklist = {
      ...(selectedTrip.checklist || {}),
      [key]: !selectedTrip.checklist?.[key],
    };

    try {
      const updated = await apiUpdateTrip(selectedTrip.id, {
        checklist: nextChecklist,
      });
      setSelectedTrip(updated);
      setTrips((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (error) {
      notify(error?.userMessage || "Unable to update checklist.", "error");
    }
  };

  const handleSendChatMessage = async () => {
    if (!selectedTrip?.id || !chatMessage.trim()) return;

    try {
      const message = await apiSendTripMessage(selectedTrip.id, {
        senderName: "You",
        content: chatMessage.trim(),
        messageType: "text",
      });

      setTripMessages((current) => [...current, message]);
      setChatMessage("");
    } catch (error) {
      notify(error?.userMessage || "Unable to send message.", "error");
    }
  };

  const handleAskPocketGuide = async () => {
    if (!selectedTrip?.id || !guidePrompt.trim() || askingGuide) return;

    try {
      setAskingGuide(true);
      const response = await apiAskPocketGuide(selectedTrip.id, guidePrompt.trim());
      setTripMessages((current) => [
        ...current,
        {
          id: Date.now(),
          senderName: "PocketGuide",
          content: response,
          messageType: "ai",
          createdAt: new Date().toISOString(),
        },
      ]);
      setGuidePrompt("");
    } catch (error) {
      notify(error?.userMessage || "PocketGuide is unavailable right now.", "error");
    } finally {
      setAskingGuide(false);
    }
  };

  const convertedValue = convertCurrency(convAmount, convFrom, convTo);

  return (
    <div className="min-h-full bg-[#f5efe6]">
      {/* Header */}
      <div className="bg-[#f8f4ee] border-b border-[#d9c7b0]">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-[#5a1a1a]">
              ✈️ Itenera
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Plan trips, track checklists, convert currencies, and ask PocketGuide.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowForm(!showForm)}
            className="bg-[#5a1a1a] hover:bg-[#471414] text-white px-5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer"
          >
            {showForm ? "Close Form" : "+ Create Trip"}
          </button>
        </div>
      </div>

      {banner.text && (
        <div className="max-w-7xl mx-auto px-6 pt-4">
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

      {/* Create Trip Form */}
      {showForm && (
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl p-6">
            <h2 className="text-lg font-semibold text-[#5a1a1a] mb-4">
              Create New Trip
            </h2>

            <div className="grid md:grid-cols-2 gap-4">
              <input
                placeholder="Trip Name *"
                value={tripData.name}
                onChange={(e) => setTripData({ ...tripData, name: e.target.value })}
                className="p-3 bg-white rounded-xl border text-sm"
              />

              <input
                placeholder="Destination *"
                value={tripData.destination}
                onChange={(e) =>
                  setTripData({ ...tripData, destination: e.target.value })
                }
                className="p-3 bg-white rounded-xl border text-sm"
              />

              <input
                placeholder="Group Name (optional)"
                value={tripData.groupName}
                onChange={(e) =>
                  setTripData({ ...tripData, groupName: e.target.value })
                }
                className="p-3 bg-white rounded-xl border text-sm"
              />

              <input
                placeholder="Budget (₹)"
                type="number"
                value={tripData.budget}
                onChange={(e) => setTripData({ ...tripData, budget: e.target.value })}
                className="p-3 bg-white rounded-xl border text-sm"
              />

              <input
                placeholder="Days"
                type="number"
                value={tripData.days}
                onChange={(e) => setTripData({ ...tripData, days: e.target.value })}
                className="p-3 bg-white rounded-xl border text-sm"
              />

              <input
                placeholder="Travellers"
                type="number"
                value={tripData.travellers}
                onChange={(e) =>
                  setTripData({ ...tripData, travellers: e.target.value })
                }
                className="p-3 bg-white rounded-xl border text-sm"
              />

              <textarea
                placeholder="Invite friends/family as Name:Phone, Name:Phone (optional)"
                value={tripData.invitees}
                onChange={(e) => setTripData({ ...tripData, invitees: e.target.value })}
                className="p-3 bg-white rounded-xl border md:col-span-2 min-h-[80px] text-sm"
              />
            </div>

            <button
              type="button"
              onClick={handleCreateTrip}
              className="mt-5 bg-[#5a1a1a] hover:bg-[#471414] text-white px-6 py-2.5 rounded-xl text-sm font-medium cursor-pointer"
            >
              Save Trip
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Trips List */}
          <div className="lg:col-span-2">
            <h2 className="text-lg font-semibold text-[#5a1a1a] mb-4">Your Trips</h2>

            {loading ? (
              <p className="text-gray-500 text-sm py-8">Loading trips...</p>
            ) : trips.length === 0 ? (
              <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl p-10 text-center">
                <p className="text-gray-500 text-sm">
                  No trips planned yet. Click &ldquo;+ Create Trip&rdquo; to begin!
                </p>
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-5">
                {trips.map((trip) => (
                  <div
                    key={trip.id}
                    onClick={() => {
                      setSelectedTrip(trip);
                      setConvAmount(String(trip.budget || 100000));
                    }}
                    className={`bg-[#f8f4ee] border rounded-2xl p-5 cursor-pointer transition ${
                      selectedTrip?.id === trip.id
                        ? "border-[#5a1a1a] ring-2 ring-[#5a1a1a]/15 shadow-sm"
                        : "border-[#d9c7b0]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-semibold text-[#5a1a1a]">
                          {trip.name}
                        </h3>
                        <p className="text-sm text-gray-600 mt-0.5">
                          📍 {trip.destination}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteTrip(e, trip.id)}
                        className="text-red-500 hover:text-red-700 text-sm cursor-pointer"
                        title="Delete trip"
                      >
                        🗑️
                      </button>
                    </div>

                    <div className="mt-4 space-y-1.5 text-sm text-gray-700">
                      <p>💰 ₹{Number(trip.budget || 0).toLocaleString()}</p>
                      <p>🗓️ {trip.days} Days</p>
                      <p>👥 {trip.travellers} Travellers</p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <span className="bg-[#efe7dc] text-[#5a1a1a] px-3 py-1 rounded-full text-xs font-medium">
                        {trip.status}
                      </span>

                      {trip.invites?.length > 0 && (
                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-medium">
                          {trip.invites.length} invite{trip.invites.length > 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Side */}
          <div className="space-y-6">
            {/* PocketGuide & Trip Chat */}
            <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl p-5">
              <h2 className="text-base font-semibold text-[#5a1a1a] mb-2">
                🧠 Trip PocketGuide & Group Chat
              </h2>

              {selectedTrip ? (
                <>
                  <p className="text-xs text-gray-600 mb-3">
                    Active trip: <span className="font-semibold">{selectedTrip.name}</span>
                  </p>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 mb-4">
                    {tripMessages.length === 0 ? (
                      <p className="text-xs text-gray-500 py-3">
                        No messages yet. Ask PocketGuide or message your group.
                      </p>
                    ) : (
                      tripMessages.map((message) => (
                        <div
                          key={message.id}
                          className={`rounded-xl p-3 text-xs ${
                            message.messageType === "ai"
                              ? "bg-blue-50 border border-blue-100"
                              : "bg-white border border-[#e0d1bf]"
                          }`}
                        >
                          <p className="font-semibold text-[#5a1a1a]">
                            {message.senderName}
                          </p>
                          <FormattedText
                            text={message.content}
                            className="text-gray-700 mt-1"
                          />
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-2 border-t border-[#e0d1bf] pt-3">
                    <textarea
                      placeholder="Ask PocketGuide for itinerary, packing, or budget tips..."
                      value={guidePrompt}
                      onChange={(e) => setGuidePrompt(e.target.value)}
                      className="w-full p-2.5 bg-white rounded-xl border text-xs min-h-[70px]"
                    />
                    <button
                      type="button"
                      onClick={handleAskPocketGuide}
                      disabled={askingGuide || !guidePrompt.trim()}
                      className="w-full bg-[#5a1a1a] hover:bg-[#471414] text-white px-4 py-2 rounded-xl text-xs font-medium transition disabled:opacity-50 cursor-pointer"
                    >
                      {askingGuide ? "Asking PocketGuide..." : "Ask PocketGuide AI"}
                    </button>
                  </div>

                  <div className="space-y-2 border-t border-[#e0d1bf] pt-3 mt-3">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Message trip group..."
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSendChatMessage();
                        }}
                        className="flex-1 px-3 py-2 bg-white rounded-xl border text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleSendChatMessage}
                        className="bg-[#5a1a1a] hover:bg-[#471414] text-white px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="text-xs text-gray-600">
                  Create or select a trip to unlock group chat and PocketGuide AI.
                </p>
              )}
            </div>

            {/* Interactive Currency Converter */}
            <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl p-5">
              <h2 className="text-base font-semibold text-[#5a1a1a] mb-3">
                💱 Currency Converter
              </h2>

              <div className="space-y-3">
                <input
                  type="number"
                  value={convAmount}
                  onChange={(e) => setConvAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-gray-300 rounded-xl text-sm"
                  placeholder="Amount"
                />

                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={convFrom}
                    onChange={(e) => setConvFrom(e.target.value)}
                    className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                  >
                    {CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code} ({CURRENCY_RATES[code].symbol})
                      </option>
                    ))}
                  </select>
                  <select
                    value={convTo}
                    onChange={(e) => setConvTo(e.target.value)}
                    className="px-3 py-2 bg-white border border-gray-300 rounded-xl text-xs"
                  >
                    {CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {code} ({CURRENCY_RATES[code].symbol})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="p-3 bg-white rounded-xl border border-[#e0d1bf]">
                  <p className="text-xs text-gray-500">Converted Estimate</p>
                  <p className="text-lg font-bold text-[#5a1a1a]">
                    {CURRENCY_RATES[convTo]?.symbol}
                    {convertedValue.toLocaleString(undefined, {
                      maximumFractionDigits: 2,
                    })}{" "}
                    {convTo}
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Travel Checklist */}
            <div className="bg-[#f8f4ee] border border-[#d9c7b0] rounded-2xl p-5">
              <h2 className="text-base font-semibold text-[#5a1a1a] mb-3">
                📋 Travel Checklist
              </h2>

              {selectedTrip ? (
                <div className="space-y-2">
                  {CHECKLIST_ITEMS.map((item) => {
                    const checked = Boolean(selectedTrip.checklist?.[item.key]);
                    return (
                      <label
                        key={item.key}
                        className="flex items-center gap-3 p-2.5 bg-white rounded-xl border border-[#e5d8c6] cursor-pointer text-sm"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleChecklist(item.key)}
                          className="accent-[#5a1a1a]"
                        />
                        <span className={checked ? "line-through text-gray-400" : "text-gray-800"}>
                          {item.label}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-gray-500">
                  Select a trip to track passport, visa, flights, and stays.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
