
import { ImagePlus } from "lucide-react";
import { useState } from "react";
import { donationUnits, foodCategories } from "../data/demoData.js";
import { getDateOffset } from "../utils/format.js";
import Modal from "./Modal.jsx";
import LocationPicker from "./LocationPicker.jsx";

const emptyDonation = {
  name: "",
  category: "Produce",
  description: "",
  quantity: "",
  unit: "boxes",
  pickupStreet: "",
  pickupCity: "",
  pickupGovernorate: "",
  pickupLatitude: null,
  pickupLongitude: null,
  expirationDate: "",
  pickupDeadline: "",
  image: "",
};

function DonationFormModal({
  initialDonation,
  onClose,
  onSave,
  saving = false,
}) {
  const [form, setForm] = useState(() =>
    initialDonation
      ? {
          ...emptyDonation,
          ...initialDonation,
          pickupStreet:
            initialDonation.pickupStreet || initialDonation.location || "",
          pickupCity: initialDonation.pickupCity || "",
          pickupGovernorate: initialDonation.pickupGovernorate || "",
          pickupLatitude: initialDonation.pickupLatitude ?? null,
          pickupLongitude: initialDonation.pickupLongitude ?? null,
        }
      : emptyDonation,
  );

  const [error, setError] = useState("");
  const isEditing = Boolean(initialDonation);

  const updateForm = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
    setError("");
  };

  const updateLocation = (latitude, longitude) => {
    setForm((current) => ({
      ...current,
      pickupLatitude: latitude,
      pickupLongitude: longitude,
    }));
    setError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      return;
    }

    if (
      form.pickupLatitude === null ||
      form.pickupLongitude === null
    ) {
      setError("Please select the pickup location on the map.");
      return;
    }

    try {
      const donationData = {
        ...form,
        location: [
          form.pickupStreet,
          form.pickupCity,
          form.pickupGovernorate,
        ]
          .filter(Boolean)
          .join(", "),
      };

      await onSave(donationData);
    } catch (saveError) {
      setError(saveError.message);
    }
  };

  return (
    <Modal
      title={isEditing ? "Edit food donation" : "Add a food donation"}
      description="Tell local organizations what is available and how to collect it."
      onClose={onClose}
      size="large"
    >
      <form className="data-form donation-form" onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="form-field form-field-wide">
            <span>Food name</span>
            <input
              maxLength={70}
              name="name"
              onChange={updateForm}
              placeholder="e.g. Seasonal produce boxes"
              required
              value={form.name}
            />
          </label>

          <label className="form-field">
            <span>Food category</span>
            <select
              name="category"
              onChange={updateForm}
              required
              value={form.category}
            >
              {foodCategories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </label>

          <label className="form-field">
            <span>Quantity</span>
            <span className="quantity-input">
              <input
                aria-label="Food quantity"
                min="1"
                name="quantity"
                onChange={updateForm}
                placeholder="e.g. 12"
                required
                step="any"
                type="number"
                value={form.quantity}
              />
              <select
                aria-label="Quantity unit"
                name="unit"
                onChange={updateForm}
                value={form.unit}
              >
                {donationUnits.map((unit) => (
                  <option key={unit}>{unit}</option>
                ))}
              </select>
            </span>
          </label>

          <label className="form-field form-field-wide">
            <span>Description</span>
            <textarea
              maxLength={300}
              name="description"
              onChange={updateForm}
              placeholder="Share useful details about ingredients, packaging, or storage."
              required
              rows="3"
              value={form.description}
            />
          </label>

          <div className="form-field form-field-wide">
            <span>Pickup address</span>
          </div>

          <label className="form-field form-field-wide">
            <span>Street address</span>
            <input
              maxLength={150}
              name="pickupStreet"
              onChange={updateForm}
              placeholder="Building number, street name, area..."
              required
              value={form.pickupStreet}
            />
          </label>

          <label className="form-field">
            <span>City</span>
            <input
              maxLength={80}
              name="pickupCity"
              onChange={updateForm}
              placeholder="e.g. Tanta"
              required
              value={form.pickupCity}
            />
          </label>

          <label className="form-field">
            <span>Governorate</span>
            <input
              maxLength={80}
              name="pickupGovernorate"
              onChange={updateForm}
              placeholder="e.g. Gharbia"
              required
              value={form.pickupGovernorate}
            />
          </label>

          <div className="form-field form-field-wide">
            <span>Exact pickup location</span>
            <p className="form-helper">
              Zoom in and click the exact location where the volunteer
              should collect the food.
            </p>

            <LocationPicker
              latitude={form.pickupLatitude}
              longitude={form.pickupLongitude}
              onChange={updateLocation}
            />
          </div>

          <label className="form-field">
            <span>Expiration date</span>
            <input
              min={getDateOffset(0)}
              name="expirationDate"
              onChange={updateForm}
              required
              type="date"
              value={form.expirationDate}
            />
          </label>

          <label className="form-field">
            <span>Pickup deadline</span>
            <input
              max={form.expirationDate || undefined}
              min={getDateOffset(0)}
              name="pickupDeadline"
              onChange={updateForm}
              required
              type="date"
              value={form.pickupDeadline}
            />
          </label>

          <label className="form-field form-field-wide">
            <span>
              Photo URL <small>Optional</small>
            </span>
            <span className="image-url-input">
              <ImagePlus size={18} />
              <input
                name="image"
                onChange={updateForm}
                placeholder="https://example.com/food.jpg"
                type="url"
                value={form.image || ""}
              />
            </span>
          </label>
        </div>

        <p className="form-helper">
          Please only offer food that is safe to store and transport.
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="modal-form-actions">
          <button
            className="button button-muted"
            onClick={onClose}
            type="button"
          >
            Cancel
          </button>

          <button
            className="button button-green"
            disabled={saving}
            type="submit"
          >
            {saving
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Publish donation"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default DonationFormModal;
