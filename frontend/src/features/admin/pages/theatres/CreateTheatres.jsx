import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import adminApi from "../../api/adminApi";
import LocationPickerModal from "../../components/LocationIckupModel";
import "../theatres/TheatrePages.css";

const CreateTheatre = () => {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        address: "",
        phone:'',
        city: "",
        state: "",
        pincode: "",
        latitude: "",
        longitude: "",
    });

    const [error, setError] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [mapOpen, setMapOpen] = useState(false);

    const hasLocation = form.latitude !== "" && form.longitude !== "";

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,
            // pincode accepts digits only
            [name]: name === "pincode" ? value.replace(/\D/g, "") : value,
        }));
    };

    // called when the admin clicks "Confirm Location" in the popup
    const handleLocationConfirm = (lat, lng) => {
        setForm((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng,
        }));
        setError("");
        setMapOpen(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim()) return setError("Theatre name is required.");
        if (!form.address.trim()) return setError("Address is required.");
        if (!form.city.trim()) return setError("City is required.");
        if (!form.state.trim()) return setError("State is required.");
        if (!form.pincode.trim()) return setError("Pincode is required.");
        if (form.pincode.trim().length !== 6)
            return setError("Pincode must be 6 digits.");
        if (!hasLocation)
            return setError("Please choose the theatre location on the map.");

        try {
            setSubmitting(true);
            setError("");

            await adminApi.createTheatre({
                name: form.name.trim(),
                address: form.address.trim(),
                phone: form.phone.trim(),
                city: form.city.trim(),
                state: form.state.trim(),
                pincode: form.pincode.trim(),
                latitude: Number(form.latitude),
                longitude: Number(form.longitude),
            });

            navigate("/admin/theatres");
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to create theatre."
            );
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="theatre-form-page">

            <div className="theatre-form-top">
                <div className="theatre-form-header">
                    <span className="theatre-eyebrow">THEATRE MANAGEMENT</span>
                    <h1>Create Theatre</h1>
                    <p>Add a new theatre to the Bookora network.</p>
                </div>

                <Link to="/admin/theatres" className="theatre-back-link">
                    ← Back
                </Link>
            </div>

            <div className="theatre-form-card">

                <div className="theatre-form-card-head">
                    <h2>Theatre Information</h2>
                    <p>Provide the location details for this theatre.</p>
                </div>

                {error && (
                    <div className="theatre-alert" role="alert">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>

                    <div className="theatre-form-grid">

                        <div className="theatre-form-group full">
                            <label htmlFor="name">
                                Theatre Name <span className="theatre-required">*</span>
                            </label>
                            <input
                                id="name"
                                name="name"
                                placeholder="e.g. Bookora Cinemas Hyderabad"
                                value={form.name}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="theatre-form-group full">
                            <label htmlFor="address">
                                Address <span className="theatre-required">*</span>
                            </label>
                            <textarea
                                id="address"
                                name="address"
                                rows="3"
                                placeholder="Enter complete address"
                                value={form.address}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="theatre-form-group">
                            <label htmlFor="city">
                                City <span className="theatre-required">*</span>
                            </label>
                            <input
                                id="city"
                                name="city"
                                placeholder="Hyderabad"
                                value={form.city}
                                onChange={handleChange}
                            />
                        </div>

                        <div className="theatre-form-group">
                            <label htmlFor="state">
                                State <span className="theatre-required">*</span>
                            </label>
                            <input
                                id="state"
                                name="state"
                                placeholder="Telangana"
                                value={form.state}
                                onChange={handleChange}
                            />
                        </div>
                        <div className="admin-field">
    <label>Phone Number</label>

    <input
        type="tel"
        name="phone"
         placeholder="81xxxxxxxx"
        value={form.phone}
        onChange={handleChange}
    />
</div>

                        <div className="theatre-form-group">
                            <label htmlFor="pincode">
                                Pincode <span className="theatre-required">*</span>
                            </label>
                            <input
                                id="pincode"
                                name="pincode"
                                inputMode="numeric"
                                maxLength={6}
                                placeholder="500001"
                                value={form.pincode}
                                onChange={handleChange}
                            />
                        </div>

                        {/* ---------- LOCATION (opens popup) ---------- */}
                        <div className="theatre-form-group full">
                            <label>
                                Theatre Location <span className="theatre-required">*</span>
                            </label>

                            <div className="theatre-location-summary">
                                <div className="theatre-location-info">
                                    <span className="theatre-location-label">
                                        Coordinates
                                    </span>

                                    <strong
                                        className={
                                            hasLocation ? "" : "theatre-location-empty"
                                        }
                                    >
                                        {hasLocation
                                            ? `${form.latitude}, ${form.longitude}`
                                            : "Not set"}
                                    </strong>
                                </div>

                                <button
                                    type="button"
                                    className="theatre-cancel-button"
                                    onClick={() => setMapOpen(true)}
                                >
                                    {hasLocation ? "Change on map" : "Choose on map"}
                                </button>
                            </div>
                        </div>

                    </div>

                    <div className="theatre-form-actions">
                        <Link to="/admin/theatres" className="theatre-cancel-button">
                            Cancel
                        </Link>

                        <button
                            type="submit"
                            className="theatre-submit-button"
                            disabled={submitting}
                        >
                            {submitting ? "Creating..." : "Create Theatre"}
                        </button>
                    </div>

                </form>
            </div>

            {/* ---------- MAP POPUP ---------- */}
            <LocationPickerModal
                open={mapOpen}
                latitude={form.latitude}
                longitude={form.longitude}
                addressParts={{
                    address: form.address,
                    city: form.city,
                    state: form.state,
                    pincode: form.pincode,
                }}
                onConfirm={handleLocationConfirm}
                onClose={() => setMapOpen(false)}
            />
        </div>
    );
};

export default CreateTheatre;