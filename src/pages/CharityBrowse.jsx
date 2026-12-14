import { Search, SlidersHorizontal } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardPageHeader from "../components/DashboardPageHeader.jsx";
import DonationCard from "../components/DonationCard.jsx";
import DonationDetailsModal from "../components/DonationDetailsModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";
import { foodCategories } from "../data/demoData.js";
import { getDateOffset, isPastDate } from "../utils/format.js";
import {
  recommendDonation,
  getAiRecommendations,
  isDonationEligible,
} from "../utils/recommendations.js";

function formatDonation(row) {
  return {
    id: row.id,
    donorId: row.donor_id,
    name: row.food_name,
    category: row.category,
    description: row.description || "",
    quantity: Number(row.quantity),
    unit: row.unit,
    location: row.location,
    expirationDate: row.expiration_date,
    pickupDeadline: row.pickup_deadline?.slice(0, 10),
    image: row.image_url || "",
    status:
      row.status.charAt(0).toUpperCase() + row.status.slice(1).toLowerCase(),
    createdAt: row.created_at,
  };
}

function CharityBrowse() {
  const { user, notify } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();
  const [donations, setDonations] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  // Python AI recommendations
  const [aiRecommendations, setAiRecommendations] = useState({});
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSucceeded, setAiSucceeded] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const [location, setLocation] = useState("");
  const [expiresWithin, setExpiresWithin] = useState("Any date");

  const today = getDateOffset(0);
  const donationId = searchParams.get("donation");

  const fetchBrowseData = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError("");

    try {
      // Get available donations
      const { data: donationData, error: donationError } = await supabase
        .from("donations")
        .select("*")
        .eq("status", "available")
        .order("created_at", { ascending: false });

      if (donationError) throw donationError;

      // Get this charity's previous requests
      const { data: requestData, error: requestError } = await supabase
        .from("donation_requests")
        .select("donation_id, status")
        .eq("charity_id", user.id);

      if (requestError) throw requestError;

      setDonations((donationData || []).map(formatDonation));
      setMyRequests(requestData || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchBrowseData();
  }, [fetchBrowseData]);

  const selectedDonation = useMemo(
    () => donations.find((item) => String(item.id) === donationId),
    [donations, donationId],
  );

  const closeDetails = () => {
    setSearchParams({}, { replace: true });
  };

  // Apply search and filters before sending donations to the AI
  const availableDonations = useMemo(() => {
    return donations.filter((donation) => {
      if (
        donation.status !== "Available" ||
        donation.expirationDate < today ||
        donation.pickupDeadline < today
      ) {
        return false;
      }

      const searchText =
        `${donation.name} ${donation.description} ${donation.category} ${donation.location}`.toLowerCase();

      if (!searchText.includes(search.toLowerCase())) return false;

      if (category !== "All categories" && donation.category !== category) {
        return false;
      }

      if (
        location &&
        !donation.location.toLowerCase().includes(location.toLowerCase())
      ) {
        return false;
      }

      if (
        expiresWithin !== "Any date" &&
        donation.expirationDate > getDateOffset(Number(expiresWithin))
      ) {
        return false;
      }

      return true;
    });
  }, [donations, search, category, location, expiresWithin, today]);

  // Get recommendations from Python AI Engine
  useEffect(() => {
    let cancelled = false;

    async function loadAiRecommendations() {
      if (!user?.id) {
        setAiRecommendations({});
        setAiSucceeded(false);
        setAiLoading(false);
        return;
      }

      if (!availableDonations.length) {
        setAiRecommendations({});
        setAiSucceeded(true);
        setAiLoading(false);
        return;
      }

      setAiLoading(true);
      setAiSucceeded(false);

      try {
        const results = await getAiRecommendations(availableDonations, user);

        if (!cancelled) {
          setAiRecommendations(results);
          setAiSucceeded(true);
        }
      } catch (err) {
        console.error("AI recommendation error:", err);

        if (!cancelled) {
          setAiRecommendations({});
          setAiSucceeded(false);
        }
      } finally {
        if (!cancelled) {
          setAiLoading(false);
        }
      }
    }

    loadAiRecommendations();

    return () => {
      cancelled = true;
    };
  }, [availableDonations, user]);

  // Use AI scores when available, otherwise use the existing recommendation function
  const rankedDonations = useMemo(() => {
    // Python worked successfully:
    // Show only donations that passed AI constraints.
    if (aiSucceeded) {
      return availableDonations
        .filter((donation) =>
          Object.hasOwn(aiRecommendations, String(donation.id)),
        )
        .map((donation) => ({
          donation,
          recommendation: aiRecommendations[String(donation.id)],
        }))
        .sort((a, b) => b.recommendation.score - a.recommendation.score);
    }

    // Python failed:
    // Use the old JavaScript recommendation as fallback.

    return availableDonations
      .filter((donation) => isDonationEligible(donation, user))
      .map((donation) => ({
        donation,
        recommendation: recommendDonation(donation, user),
      }))
      .sort((a, b) => b.recommendation.score - a.recommendation.score);
  }, [availableDonations, aiRecommendations, aiSucceeded, user]);

  const hasRequested = (id) =>
    myRequests.some((request) => String(request.donation_id) === String(id));

  const requestState = selectedDonation
    ? hasRequested(selectedDonation.id)
      ? "requested"
      : selectedDonation.status !== "Available" ||
          isPastDate(selectedDonation.expirationDate) ||
          isPastDate(selectedDonation.pickupDeadline)
        ? "expired"
        : "ready"
    : "ready";

  const handleRequest = async (note) => {
    if (!selectedDonation || sending) return;

    setSending(true);

    try {
      if (hasRequested(selectedDonation.id)) {
        throw new Error(
          "Your organization has already requested this donation.",
        );
      }

      if (
        selectedDonation.status !== "Available" ||
        isPastDate(selectedDonation.expirationDate) ||
        isPastDate(selectedDonation.pickupDeadline)
      ) {
        throw new Error(
          "This donation is no longer available or has passed its pickup date.",
        );
      }

      const { error } = await supabase.rpc("request_donation", {
        p_donation_id: selectedDonation.id,
        p_message: note.trim(),
      });

      if (error) throw error;

      notify("Request sent. The donor will review it soon.");

      closeDetails();
      await fetchBrowseData();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSending(false);
    }
  };

  // Use the AI recommendation in the details modal too

  const selectedRecommendation = selectedDonation
    ? aiSucceeded
      ? aiRecommendations[String(selectedDonation.id)] || null
      : isDonationEligible(selectedDonation, user)
        ? recommendDonation(selectedDonation, user)
        : null
    : null;

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Find good food"
        description="Browse available donations and request food that fits your organization’s needs."
      />

      <div className="browse-intro">
        <span>
          <SlidersHorizontal size={18} />
        </span>
        <p>
          Suggestions are sorted using AI-powered matching of food needs,
          location, and pickup urgency.
        </p>
      </div>

      <div className="filter-toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Search food donations"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search food or pickup address"
            value={search}
          />
        </label>

        <label className="filter-field">
          <span>Category</span>
          <select
            onChange={(event) => setCategory(event.target.value)}
            value={category}
          >
            <option>All categories</option>
            {foodCategories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <label className="filter-field">
          <span>Location</span>
          <input
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Neighborhood"
            value={location}
          />
        </label>

        <label className="filter-field">
          <span>Expires within</span>
          <select
            onChange={(event) => setExpiresWithin(event.target.value)}
            value={expiresWithin}
          >
            <option>Any date</option>
            <option value="1">1 day</option>
            <option value="3">3 days</option>
            <option value="7">7 days</option>
          </select>
        </label>
      </div>

      {loading ? (
        <div className="py-10 text-center text-slate-500">
          Loading available donations...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
          <button
            onClick={fetchBrowseData}
            className="ml-2 font-semibold underline"
            type="button"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          <div className="results-heading">
            <strong>
              {rankedDonations.length}{" "}
              {rankedDonations.length === 1
                ? "available donation"
                : "available donations"}
            </strong>

            <span>
              {aiLoading
                ? "AI is analyzing donations..."
                : "Recommended matches appear first"}
            </span>
          </div>

          {rankedDonations.length ? (
            <div className="donation-card-grid">
              {rankedDonations.map(({ donation, recommendation }) => {
                const alreadyRequested = hasRequested(donation.id);

                return (
                  <DonationCard
                    key={donation.id}
                    donation={donation}
                    recommendation={recommendation}
                    requestState={alreadyRequested ? "requested" : "ready"}
                    onView={() => setSearchParams({ donation: donation.id })}
                    onRequest={() => setSearchParams({ donation: donation.id })}
                  />
                );
              })}
            </div>
          ) : (
            <EmptyState
              title="No donations match those filters"
              description="Try a different search or check back later for new food listings."
            />
          )}
        </>
      )}

      {selectedDonation && (
        <DonationDetailsModal
          donation={selectedDonation}
          donor={null}
          recommendation={selectedRecommendation}
          onClose={closeDetails}
          onRequest={handleRequest}
          requestState={requestState}
        />
      )}
    </div>
  );
}

export default CharityBrowse;
