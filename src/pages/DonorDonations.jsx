import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";

import ConfirmDialog from "../components/ConfirmDialog.jsx";
import DashboardPageHeader from "../components/DashboardPageHeader.jsx";
import DonationDetailsModal from "../components/DonationDetailsModal.jsx";
import DonationFormModal from "../components/DonationFormModal.jsx";
import EmptyState from "../components/EmptyState.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

import { useApp } from "../context/useApp.js";
import { supabase } from "../lib/supabase.js";
import { formatDate, getDateOffset } from "../utils/format.js";

// Convert database row to the format used by React

function formatDonation(row) {
  return {
    id: row.id,
    donorId: row.donor_id,
    name: row.food_name,
    category: row.category,
    description: row.description || "",
    quantity: Number(row.quantity),
    unit: row.unit,

    location: row.location || "",
    pickupStreet: row.pickup_street || "",
    pickupCity: row.pickup_city || "",
    pickupGovernorate: row.pickup_governorate || "",

    pickupLatitude: row.pickup_latitude ?? null,
    pickupLongitude: row.pickup_longitude ?? null,

    expirationDate: row.expiration_date,
    pickupDeadline: row.pickup_deadline?.slice(0, 10),
    image: row.image_url || "",
    status: row.status.charAt(0).toUpperCase() + row.status.slice(1),
    createdAt: row.created_at,
  };
}

// Convert React form data to database columns

function prepareDonation(draft, userId) {
  const pickupStreet = draft.pickupStreet.trim();
  const pickupCity = draft.pickupCity.trim();
  const pickupGovernorate = draft.pickupGovernorate.trim();

  return {
    donor_id: userId,
    food_name: draft.name.trim(),
    category: draft.category,
    description: draft.description.trim(),
    quantity: Number(draft.quantity),
    unit: draft.unit,

    location: [pickupStreet, pickupCity, pickupGovernorate].join(", "),

    pickup_street: pickupStreet,
    pickup_city: pickupCity,
    pickup_governorate: pickupGovernorate,

    pickup_latitude: Number(draft.pickupLatitude),
    pickup_longitude: Number(draft.pickupLongitude),

    expiration_date: draft.expirationDate,
    pickup_deadline: new Date(`${draft.pickupDeadline}T23:59:59`).toISOString(),
    image_url: draft.image?.trim() || null,
  };
}

function validateDonation(draft) {
  const quantity = Number(draft.quantity);

  const latitude = Number(draft.pickupLatitude);
  const longitude = Number(draft.pickupLongitude);

  if (
    draft.pickupLatitude === null ||
    draft.pickupLatitude === undefined ||
    draft.pickupLongitude === null ||
    draft.pickupLongitude === undefined ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Please select a valid pickup location on the map.");
  }

  if (!draft.name?.trim()) throw new Error("Enter a food name.");
  if (!draft.category) throw new Error("Choose a food category.");
  if (!draft.description?.trim()) {
    throw new Error("Add a short food description.");
  }

  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Quantity must be greater than zero.");
  }

  if (!draft.unit) throw new Error("Choose a quantity unit.");

  if (!draft.pickupStreet?.trim()) {
    throw new Error("Enter the pickup street address.");
  }

  if (!draft.pickupCity?.trim()) {
    throw new Error("Enter the pickup city.");
  }

  if (!draft.pickupGovernorate?.trim()) {
    throw new Error("Enter the pickup governorate.");
  }

  if (!draft.expirationDate || !draft.pickupDeadline) {
    throw new Error("Enter both dates.");
  }

  if (draft.expirationDate < getDateOffset(0)) {
    throw new Error("Expiration date cannot be in the past.");
  }

  if (draft.pickupDeadline < getDateOffset(0)) {
    throw new Error("Pickup deadline cannot be in the past.");
  }

  if (draft.pickupDeadline > draft.expirationDate) {
    throw new Error(
      "Pickup deadline must be on or before the expiration date.",
    );
  }
}

function DonorDonations() {
  const { user, notify } = useApp();

  const [searchParams, setSearchParams] = useSearchParams();

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [localFormOpen, setLocalFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");

  const formOpen = localFormOpen || searchParams.get("new") === "1";

  // Get the current donor's donations
  const fetchDonations = useCallback(async () => {
    if (!user?.id) return;

    setLoading(true);
    setPageError("");

    const { data, error } = await supabase
      .from("donations")
      .select("*")
      .eq("donor_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      setPageError(error.message);
      setDonations([]);
    } else {
      setDonations(data.map(formatDonation));
    }

    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    fetchDonations();
  }, [fetchDonations]);

  const closeForm = () => {
    setLocalFormOpen(false);
    setEditing(null);

    if (searchParams.has("new")) {
      setSearchParams({}, { replace: true });
    }
  };

  const visibleDonations = useMemo(() => {
    return donations.filter((donation) => {
      const text =
        `${donation.name} ${donation.category} ${donation.location}`.toLowerCase();

      return (
        text.includes(search.toLowerCase()) &&
        (statusFilter === "All statuses" || donation.status === statusFilter)
      );
    });
  }, [donations, search, statusFilter]);

  // Add or edit a donation
  const saveDonation = async (draft) => {
    try {
      validateDonation(draft);

      if (editing && !["Available", "Rejected"].includes(editing.status)) {
        throw new Error("Only available or rejected donations can be edited.");
      }

      setSaving(true);

      const donationData = prepareDonation(draft, user.id);

      let error;

      if (editing) {
        const { error: updateError } = await supabase.rpc(
          "update_own_donation",
          {
            p_donation_id: editing.id,
            p_food_name: donationData.food_name,
            p_category: donationData.category,
            p_description: donationData.description,
            p_quantity: donationData.quantity,
            p_unit: donationData.unit,
            p_location: donationData.location,
            p_expiration_date: donationData.expiration_date,
            p_pickup_deadline: donationData.pickup_deadline,
            p_image_url: donationData.image_url,
            p_pickup_street: donationData.pickup_street,
            p_pickup_city: donationData.pickup_city,
            p_pickup_governorate: donationData.pickup_governorate,

            p_pickup_latitude: donationData.pickup_latitude,
            p_pickup_longitude: donationData.pickup_longitude,
          },
        );

        error = updateError;
      } else {
        const result = await supabase.from("donations").insert(donationData);

        error = result.error;
      }

      if (error) throw error;

      await fetchDonations();

      notify(
        editing
          ? "Donation details updated."
          : "Your donation is now listed for local organizations.",
        "success",
      );

      closeForm();
    } catch (error) {
      notify(error.message, "error");
    } finally {
      setSaving(false);
    }
  };

  // Delete a donation
  const confirmDelete = async () => {
    if (!deleting) return;

    try {
      if (!["Available", "Rejected"].includes(deleting.status)) {
        throw new Error(
          "This donation has an active request or delivery and cannot be removed.",
        );
      }

      const { error } = await supabase
        .from("donations")
        .delete()
        .eq("id", deleting.id)
        .eq("donor_id", user.id);

      if (error) throw error;

      setDonations((current) =>
        current.filter((item) => item.id !== deleting.id),
      );

      setDeleting(null);
      notify("Donation removed.", "success");
    } catch (error) {
      notify(error.message, "error");
    }
  };

  const openNewDonation = () => {
    setEditing(null);
    setLocalFormOpen(true);
  };

  return (
    <div className="dashboard-page">
      <DashboardPageHeader
        title="My donations"
        description="Create food listings and follow each donation from pickup to delivery."
        action={
          <button
            className="button button-green"
            onClick={openNewDonation}
            type="button"
          >
            <Plus size={18} /> Add donation
          </button>
        }
      />

      <div className="list-toolbar">
        <label className="search-field">
          <Search size={18} />
          <input
            aria-label="Search donations"
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by food or location"
            value={search}
          />
        </label>

        <label className="filter-field">
          <span>Status</span>
          <select
            onChange={(event) => setStatusFilter(event.target.value)}
            value={statusFilter}
          >
            <option>All statuses</option>
            {[
              "Available",
              "Requested",
              "Approved",
              "Assigned",
              "Collected",
              "Delivered",
              "Rejected",
            ].map((status) => (
              <option key={status}>{status}</option>
            ))}
          </select>
        </label>

        <span className="result-count">
          {visibleDonations.length}{" "}
          {visibleDonations.length === 1 ? "donation" : "donations"}
        </span>
      </div>

      {loading ? (
        <p className="form-helper">Loading donations...</p>
      ) : pageError ? (
        <div className="form-error" role="alert">
          {pageError}
          <button
            className="button button-muted"
            onClick={fetchDonations}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : visibleDonations.length ? (
        <div className="data-table-wrap">
          <table className="data-table donation-management-table">
            <thead>
              <tr>
                <th>Food donation</th>
                <th>Quantity</th>
                <th>Pickup deadline</th>
                <th>Status</th>
                <th>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody>
              {visibleDonations.map((donation) => {
                const canManage = ["Available", "Rejected"].includes(
                  donation.status,
                );

                return (
                  <tr key={donation.id}>
                    <td>
                      <strong>{donation.name}</strong>
                      <small>
                        {donation.category} · {donation.location}
                      </small>
                    </td>

                    <td>
                      {donation.quantity} {donation.unit}
                    </td>
                    <td>{formatDate(donation.pickupDeadline)}</td>
                    <td>
                      <StatusBadge status={donation.status} />
                    </td>

                    <td className="table-actions">
                      <button
                        aria-label={`View ${donation.name}`}
                        className="icon-button"
                        onClick={() => setViewing(donation)}
                        type="button"
                      >
                        <Eye size={17} />
                      </button>

                      {canManage && (
                        <>
                          <button
                            aria-label={`Edit ${donation.name}`}
                            className="icon-button"
                            onClick={() => {
                              setEditing(donation);
                              setLocalFormOpen(true);
                            }}
                            type="button"
                          >
                            <Pencil size={17} />
                          </button>

                          <button
                            aria-label={`Delete ${donation.name}`}
                            className="icon-button icon-button-danger"
                            onClick={() => setDeleting(donation)}
                            type="button"
                          >
                            <Trash2 size={17} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <EmptyState
          title={
            donations.length
              ? "No donations match those filters"
              : "No donations yet"
          }
          description={
            donations.length
              ? "Try another search or status."
              : "Add your first food listing and make a difference in your neighborhood."
          }
          action={
            !donations.length && (
              <button
                className="button button-green"
                onClick={openNewDonation}
                type="button"
              >
                <Plus size={17} /> Add a donation
              </button>
            )
          }
        />
      )}

      {formOpen && (
        <DonationFormModal
          initialDonation={editing}
          onClose={closeForm}
          onSave={saveDonation}
          saving={saving}
        />
      )}

      {viewing && (
        <DonationDetailsModal
          donation={viewing}
          donor={user}
          onClose={() => setViewing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this donation?"
          description={`“${deleting.name}” will be removed. This can't be undone.`}
          confirmLabel="Delete donation"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}

export default DonorDonations;
