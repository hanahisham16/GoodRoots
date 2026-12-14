import {
  ArrowRight,
  ClipboardList,
  Clock3,
  HandHeart,
  PackageCheck,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import DashboardPageHeader from "../components/DashboardPageHeader.jsx";
import DonationCard from "../components/DonationCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatCard from "../components/StatCard.jsx";
import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";
import { isPastDate } from "../utils/format.js";
import {
  recommendDonation,
  getAiRecommendations,
  isDonationEligible,
} from "../utils/recommendations.js";
function CharityDashboard() {
  const { user } = useApp();
  const navigate = useNavigate();

  const [requests, setRequests] = useState([]);
  const [availableDonations, setAvailableDonations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Python AI recommendations
  const [aiRecommendations, setAiRecommendations] = useState({});
  const [aiLoading, setAiLoading] = useState(true);
  const [aiSucceeded, setAiSucceeded] = useState(false);
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user?.id) return;

      setLoading(true);
      setError("");

      try {
        // Get charity requests
        const { data: requestData, error: requestError } = await supabase
          .from("donation_requests")
          .select("id, status, donation_id")
          .eq("charity_id", user.id);

        if (requestError) throw requestError;

        // Get available donations
        const { data: donationData, error: donationError } = await supabase
          .from("donations")
          .select("*")
          .eq("status", "available")
          .order("created_at", { ascending: false });

        if (donationError) throw donationError;

        // Get deliveries related to charity requests
        let deliveryData = [];

        if (requestData?.length) {
          const requestIds = requestData.map((item) => item.id);

          const { data, error: deliveryError } = await supabase
            .from("deliveries")
            .select("request_id, status")
            .in("request_id", requestIds);

          if (deliveryError) throw deliveryError;

          deliveryData = data || [];
        }

        // Format donations for existing components
        const formattedDonations = (donationData || [])
          .map((donation) => ({
            id: donation.id,
            donorId: donation.donor_id,
            name: donation.food_name,
            category: donation.category,
            description: donation.description,
            quantity: Number(donation.quantity),
            unit: donation.unit,
            location: donation.location,
            expirationDate: donation.expiration_date,
            pickupDeadline: donation.pickup_deadline,
            image: donation.image_url || "",
            status: "Available",
            createdAt: donation.created_at,
          }))
          .filter(
            (donation) =>
              !isPastDate(donation.expirationDate) &&
              !isPastDate(donation.pickupDeadline),
          );

        setRequests(requestData || []);
        setAvailableDonations(formattedDonations);
        setDeliveries(deliveryData);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user?.id]);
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
  const pendingRequests = requests.filter(
    (request) => request.status === "pending",
  ).length;

  const completedDeliveries = deliveries.filter(
    (delivery) => delivery.status?.toLowerCase() === "delivered",
  ).length;

  const recommendations = (
    aiSucceeded
      ? availableDonations
          .filter((donation) =>
            Object.hasOwn(aiRecommendations, String(donation.id)),
          )
          .map((donation) => ({
            donation,
            recommendation: aiRecommendations[String(donation.id)],
          }))
      : availableDonations
          .filter((donation) => isDonationEligible(donation, user))
          .map((donation) => ({
            donation,
            recommendation: recommendDonation(donation, user),
          }))
  )
    .sort((a, b) => b.recommendation.score - a.recommendation.score)
    .slice(0, 3);

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title={`Welcome, ${user.organization || user.name}`}
        description="Find fresh local food that helps nourish the people you serve."
        action={
          <Link className="button button-green" to="/dashboard/charity/browse">
            <Search size={17} /> Find food
          </Link>
        }
      />

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="stats-grid">
        <StatCard
          icon={HandHeart}
          label="Requests sent"
          value={loading ? "..." : requests.length}
          note="Across all food donations"
        />

        <StatCard
          icon={Clock3}
          label="Awaiting response"
          value={loading ? "..." : pendingRequests}
          note="Requests with donors"
          tone="yellow"
        />

        <StatCard
          icon={PackageCheck}
          label="Deliveries completed"
          value={loading ? "..." : completedDeliveries}
          note="Food received by your team"
          tone="blue"
        />

        <StatCard
          icon={ClipboardList}
          label="Available nearby"
          value={loading ? "..." : availableDonations.length}
          note="Food listings to explore"
          tone="sage"
        />
      </div>

      <section className="dashboard-section">
        <div className="section-title-row">
          <div>
            <h2>Picked for your organization</h2>
            <p>
              AI-powered food recommendations based on your needs, location, and
              available donations.
            </p>
          </div>

          <Link className="inline-link" to="/dashboard/charity/browse">
            Browse all food <ArrowRight size={16} />
          </Link>
        </div>

        {loading || aiLoading ? (
          <div className="py-10 text-center text-slate-500">
            {loading
              ? "Loading recommendations..."
              : "Python AI is analyzing donations..."}
          </div>
        ) : recommendations.length ? (
          <div className="donation-card-grid">
            {recommendations.map(({ donation, recommendation }) => (
              <DonationCard
                key={donation.id}
                donation={donation}
                recommendation={recommendation}
                onView={() =>
                  navigate(`/dashboard/charity/browse?donation=${donation.id}`)
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No available food listings right now"
            description="Check back soon or update your organization’s food needs to improve recommendations."
            action={
              <Link
                className="button button-outline"
                to="/dashboard/charity/profile"
              >
                Update food needs
              </Link>
            }
          />
        )}
      </section>
    </div>
  );
}

export default CharityDashboard;
