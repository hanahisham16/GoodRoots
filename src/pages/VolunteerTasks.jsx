import { CheckCircle2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import DashboardPageHeader from "../components/DashboardPageHeader.jsx";
import DeliveryCard from "../components/DeliveryCard.jsx";
import EmptyState from "../components/EmptyState.jsx";
import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";

function VolunteerTasks() {
  const { user, notify } = useApp();

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState("");
  const [error, setError] = useState("");

  const fetchTasks = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data: deliveries, error: deliveryError } = await supabase
        .from("deliveries")
        .select(
          `
  id,
  request_id,
  pickup_location,
  delivery_location,
  pickup_latitude,
  pickup_longitude,
  delivery_latitude,
  delivery_longitude,
  status,
  created_at
`,
        )
        .eq("status", "available")
        .is("volunteer_id", null)
        .order("created_at", { ascending: false });

      if (deliveryError) throw deliveryError;

      if (!deliveries?.length) {
        setTasks([]);
        return;
      }

      const requestIds = deliveries.map((delivery) => delivery.request_id);

      const { data: requests, error: requestError } = await supabase
        .from("donation_requests")
        .select("id, donation_id, charity_id")
        .in("id", requestIds);

      if (requestError) throw requestError;

      const donationIds = [
        ...new Set(requests.map((item) => item.donation_id)),
      ];
      const charityIds = [...new Set(requests.map((item) => item.charity_id))];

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

      const donationMap = new Map(
        donations.map((item) => [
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
            expirationDate: item.expiration_date,
            pickupDeadline: item.pickup_deadline,
            image: item.image_url || "",
            status: item.status,
            createdAt: item.created_at,
          },
        ]),
      );

      const charityMap = new Map(
        charities.map((item) => [
          item.id,
          {
            id: item.id,
            name: item.full_name,
            organization: item.organization_name || item.full_name,
            location: item.address || "",
          },
        ]),
      );

      const requestMap = new Map(requests.map((item) => [item.id, item]));

      const formattedTasks = deliveries
        .map((delivery) => {
          const request = requestMap.get(delivery.request_id);
          const donation = request
            ? donationMap.get(request.donation_id)
            : null;

          if (!request || !donation) return null;

          return {
            id: delivery.id,
            requestId: delivery.request_id,
            donation,
            status: "Available",

            pickupLocation: delivery.pickup_location,
            deliveryLocation: delivery.delivery_location,

            pickupLatitude: delivery.pickup_latitude ?? null,
            pickupLongitude: delivery.pickup_longitude ?? null,
            deliveryLatitude: delivery.delivery_latitude ?? null,
            deliveryLongitude: delivery.delivery_longitude ?? null,

            createdAt: delivery.created_at,
            charity: charityMap.get(request.charity_id) || null,
            donor: null,
          };
        })
        .filter(Boolean);

      const donorIds = [
        ...new Set(
          formattedTasks.map((task) => task.donation.donorId).filter(Boolean),
        ),
      ];

      if (donorIds.length) {
        const { data: donors, error: donorError } = await supabase
          .from("profiles")
          .select("id, full_name, organization_name, address")
          .in("id", donorIds);

        if (donorError) throw donorError;

        const donorMap = new Map(
          donors.map((item) => [
            item.id,
            {
              id: item.id,
              name: item.full_name,
              organization: item.organization_name || item.full_name,
              location: item.address || "",
            },
          ]),
        );

        formattedTasks.forEach((task) => {
          task.donor = donorMap.get(task.donation.donorId) || null;
        });
      }

      setTasks(formattedTasks);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const acceptTask = async (task) => {
    setAcceptingId(task.id);

    try {
      const { error: acceptError } = await supabase.rpc(
        "accept_delivery_task",
        { p_delivery_id: task.id },
      );

      if (acceptError) throw acceptError;

      notify("Delivery accepted. It is now assigned to you.");
      await fetchTasks();
    } catch (err) {
      notify(err.message, "error");
      await fetchTasks();
    } finally {
      setAcceptingId("");
    }
  };

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="Available delivery tasks"
        description="Claim an approved food pickup and help it reach the people who need it."
      />

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-10 text-center text-slate-500">
          Loading delivery tasks...
        </div>
      ) : tasks.length ? (
        <div className="delivery-card-grid">
          {tasks.map((delivery) => (
            <DeliveryCard
              key={delivery.id}
              delivery={delivery}
              donation={delivery.donation}
              charity={delivery.charity}
              donor={delivery.donor}
              action={
                <button
                  className="button button-green"
                  disabled={acceptingId === delivery.id}
                  onClick={() => acceptTask(delivery)}
                  type="button"
                >
                  <CheckCircle2 size={17} />
                  {acceptingId === delivery.id
                    ? "Accepting…"
                    : "Accept this delivery"}
                </button>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No open delivery tasks"
          description="When a donor approves a charity’s request, its pickup will appear here for volunteers."
        />
      )}
    </div>
  );
}

export default VolunteerTasks;
