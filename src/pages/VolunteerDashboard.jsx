import { ArrowRight, CheckCircle2, Clock3, MapPin, Truck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DashboardPageHeader from "../components/DashboardPageHeader.jsx";
import DeliveryCard from "../components/DeliveryCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatCard from "../components/StatCard.jsx";
import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";
import VolunteerDeliveryMap from '../components/VolunteerDeliveryMap.jsx'

function VolunteerDashboard() {
  const { user } = useApp();

  const [availableTasks, setAvailableTasks] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setError("");

    try {
      // Fetch available and assigned deliveries
      const [
        { data: availableData, error: availableError },
        { data: assignedData, error: assignedError },
      ] = await Promise.all([
        supabase
          .from("deliveries")
          .select("*")
          .eq("status", "available")
          .is("volunteer_id", null)
          .order("created_at", { ascending: false }),

        supabase
          .from("deliveries")
          .select("*")
          .eq("volunteer_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (availableError) throw availableError;
      if (assignedError) throw assignedError;

      const allDeliveries = [...(availableData || []), ...(assignedData || [])];

      if (!allDeliveries.length) {
        setAvailableTasks([]);
        setDeliveries([]);
        return;
      }

      // Fetch related requests
      const requestIds = [
        ...new Set(allDeliveries.map((item) => item.request_id)),
      ];

      const { data: requests, error: requestError } = await supabase
        .from("donation_requests")
        .select("id, donation_id, charity_id")
        .in("id", requestIds);

      if (requestError) throw requestError;

      const donationIds = [
        ...new Set((requests || []).map((item) => item.donation_id)),
      ];

      const charityIds = [
        ...new Set((requests || []).map((item) => item.charity_id)),
      ];

      // Fetch donations and charity profiles
      const [
        { data: donations, error: donationError },
        { data: charities, error: charityError },
      ] = await Promise.all([
        supabase.from("donations").select("*").in("id", donationIds),

        supabase
          .from("profiles")
          .select("id, full_name, organization_name, address")
          .in("id", charityIds),
      ]);

      if (donationError) throw donationError;
      if (charityError) throw charityError;

      const donorIds = [
        ...new Set((donations || []).map((item) => item.donor_id)),
      ];

      let donors = [];

      if (donorIds.length) {
        const { data, error: donorError } = await supabase
          .from("profiles")
          .select("id, full_name, organization_name, address")
          .in("id", donorIds);

        if (donorError) throw donorError;
        donors = data || [];
      }

      // Create lookup maps
      const requestMap = new Map(
        (requests || []).map((item) => [item.id, item]),
      );

      const donationMap = new Map(
        (donations || []).map((item) => [
          item.id,
          {
            id: item.id,
            donorId: item.donor_id,
            name: item.food_name,
            category: item.category,
            description: item.description,
            quantity: Number(item.quantity),
            unit: item.unit,
            location: item.location,
            pickupStreet: item.pickup_street || "",
            pickupCity: item.pickup_city || "",
            pickupGovernorate: item.pickup_governorate || "",
            pickupLatitude: item.pickup_latitude ?? null,
            pickupLongitude: item.pickup_longitude ?? null,
            expirationDate: item.expiration_date,
            pickupDeadline: item.pickup_deadline,
            image: item.image_url || "",
            status: item.status,
            createdAt: item.created_at,
          },
        ]),
      );

      const profileMap = new Map(
        [...(charities || []), ...donors].map((item) => [
          item.id,
          {
            id: item.id,
            name: item.full_name,
            organization: item.organization_name || item.full_name,
            location: item.address || "",
          },
        ]),
      );

      // Format deliveries for DeliveryCard
      const formatDelivery = (delivery) => {
        const request = requestMap.get(delivery.request_id);

        if (!request) return null;

        const donation = donationMap.get(request.donation_id);

        if (!donation) return null;

        return {
          id: delivery.id,
          requestId: delivery.request_id,
          volunteerId: delivery.volunteer_id,
          status:
            delivery.status.charAt(0).toUpperCase() + delivery.status.slice(1),
          pickupLocation: delivery.pickup_location,
          deliveryLocation: delivery.delivery_location,

          // Actual saved coordinates from deliveries table
          pickupLatitude: delivery.pickup_latitude ?? null,
pickupLongitude: delivery.pickup_longitude ?? null,
          deliveryLatitude: delivery.delivery_latitude ?? null,
          deliveryLongitude: delivery.delivery_longitude ?? null,

          createdAt: delivery.created_at,
          donation,
          charity: profileMap.get(request.charity_id) || null,
          donor: profileMap.get(donation.donorId) || null,
        };
      };

      setAvailableTasks(
        (availableData || []).map(formatDelivery).filter(Boolean),
      );

      setDeliveries((assignedData || []).map(formatDelivery).filter(Boolean));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const activeDeliveries = deliveries.filter((delivery) =>
    ["Accepted", "Collected"].includes(delivery.status),
  );

  const completedDeliveries = deliveries.filter(
    (delivery) => delivery.status === "Delivered",
  );

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title={`Thanks for showing up, ${user?.name?.split(" ")[0] || "Volunteer"}`}
        description="A few helpful hours can turn a surplus into a meal for a neighbor."
        action={
          <Link className="button button-green" to="/dashboard/volunteer/tasks">
            <MapPin size={17} /> Find a delivery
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
          icon={Truck}
          label="Open delivery tasks"
          value={loading ? "..." : availableTasks.length}
          note="Approved and ready to claim"
          tone="sage"
        />

        <StatCard
          icon={Clock3}
          label="In progress"
          value={loading ? "..." : activeDeliveries.length}
          note="Your active food deliveries"
          tone="yellow"
        />

        <StatCard
          icon={CheckCircle2}
          label="Completed deliveries"
          value={loading ? "..." : completedDeliveries.length}
          note="Food safely delivered"
          tone="blue"
        />

        <StatCard
          icon={Truck}
          label="Tasks accepted"
          value={loading ? "..." : deliveries.length}
          note="All tasks assigned to you"
        />
      </div>
<VolunteerDeliveryMap
  deliveries={[...availableTasks, ...activeDeliveries]}
/>
      <section className="dashboard-section">
        <div className="section-title-row">
          <div>
            <h2>Tasks ready for a volunteer</h2>
            <p>Only donor-approved donations appear as delivery tasks.</p>
          </div>

          <Link className="inline-link" to="/dashboard/volunteer/tasks">
            See all tasks <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="py-10 text-center text-slate-500">
            Loading available tasks...
          </div>
        ) : availableTasks.length ? (
          <div className="delivery-card-grid">
            {availableTasks.slice(0, 2).map((delivery) => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                donation={delivery.donation}
                charity={delivery.charity}
                donor={delivery.donor}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No open delivery tasks"
            description="New tasks will appear here after a donor approves a charity’s request."
          />
        )}
      </section>

      <section className="dashboard-section">
        <div className="section-title-row">
          <div>
            <h2>Your active deliveries</h2>
            <p>Pick up and deliver food you have accepted.</p>
          </div>

          <Link className="inline-link" to="/dashboard/volunteer/deliveries">
            View your deliveries <ArrowRight size={16} />
          </Link>
        </div>

        {loading ? (
          <div className="py-10 text-center text-slate-500">
            Loading your deliveries...
          </div>
        ) : activeDeliveries.length ? (
          <div className="delivery-card-grid">
            {activeDeliveries.slice(0, 2).map((delivery) => (
              <DeliveryCard
                key={delivery.id}
                delivery={delivery}
                donation={delivery.donation}
                charity={delivery.charity}
                donor={delivery.donor}
              />
            ))}
          </div>
        ) : (
          <p className="quiet-note">
            You don’t have an active delivery yet. Browse tasks to help with a
            nearby pickup.
          </p>
        )}
      </section>
    </div>
  );
}

export default VolunteerDashboard;
