import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import adminApi from "../../api/adminApi";
import LocationPickerModal from "../../components/LocationIckupModel";
import "../theatres/TheatrePages.css";

const EditTheatre = () => {
    const { theatreId } = useParams();
    const navigate = useNavigate();

    const [form, setForm] = useState({
        name: "",
        address: "",
        phone: "",
        city: "",
        state: "",
        pincode: "",
        latitude: "",
        longitude: "",
    });

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [mapOpen, setMapOpen] = useState(false);

    const hasLocation =
        form.latitude !== "" &&
        form.longitude !== "";

    /*  
       LOAD THEATRE
      */

    useEffect(() => {
        const loadTheatre = async () => {
            try {
                const response =
                    await adminApi.getTheatreById(theatreId);

                const theatre = response?.data;

                setForm({
                    name: theatre?.name || "",
                    address: theatre?.address || "",
                    phone: theatre?.phone || "",
                    city: theatre?.city || "",
                    state: theatre?.state || "",
                    pincode: theatre?.pincode || "",
                    latitude:
                        theatre?.latitude !== null &&
                        theatre?.latitude !== undefined
                            ? theatre.latitude
                            : "",
                    longitude:
                        theatre?.longitude !== null &&
                        theatre?.longitude !== undefined
                            ? theatre.longitude
                            : "",
                });
            } catch (err) {
                setError(
                    err?.response?.data?.error?.message ||
                    "Unable to load theatre."
                );
            } finally {
                setLoading(false);
            }
        };

        loadTheatre();
    }, [theatreId]);

    /*  
       INPUT CHANGE
      */

    const handleChange = (e) => {
        const { name, value } = e.target;

        setForm((prev) => ({
            ...prev,

            [name]:
                name === "pincode"
                    ? value.replace(/\D/g, "")
                    : name === "phone"
                    ? value.replace(/\D/g, "")
                    : value,
        }));
    };

    /*  
       LOCATION CONFIRM
      */

    const handleLocationConfirm = (lat, lng) => {
        setForm((prev) => ({
            ...prev,
            latitude: lat,
            longitude: lng,
        }));

        setError("");
        setMapOpen(false);
    };

    /*  
       SUBMIT
      */

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!form.name.trim()) {
            return setError("Theatre name is required.");
        }

        if (!form.address.trim()) {
            return setError("Address is required.");
        }

        if (!form.city.trim()) {
            return setError("City is required.");
        }

        if (!form.state.trim()) {
            return setError("State is required.");
        }

        if (!form.phone.trim()) {
            return setError("Phone number is required.");
        }

        if (!form.pincode.trim()) {
            return setError("Pincode is required.");
        }

        if (form.pincode.trim().length !== 6) {
            return setError("Pincode must be 6 digits.");
        }

        if (!hasLocation) {
            return setError(
                "Please choose the theatre location on the map."
            );
        }

        try {
            setSubmitting(true);
            setError("");

            await adminApi.updateTheatre(
                theatreId,
                {
                    name: form.name.trim(),
                    address: form.address.trim(),
                    phone: form.phone.trim(),
                    city: form.city.trim(),
                    state: form.state.trim(),
                    pincode: form.pincode.trim(),
                    latitude: Number(form.latitude),
                    longitude: Number(form.longitude),
                }
            );

            navigate(`/admin/theatres/${theatreId}`);
        } catch (err) {
            setError(
                err?.response?.data?.error?.message ||
                "Unable to update theatre."
            );
        } finally {
            setSubmitting(false);
        }
    };

    /*  
       LOADING
      */

    if (loading) {
        return (
            <div className="admin-page">
                <div className="admin-loading-page">
                    Loading theatre...
                </div>
            </div>
        );
    }

    /*  
       UI
      */

    return (
        <div className="theatre-form-page">

            {/* HEADER */}
            <div className="theatre-form-top">

                <div className="theatre-form-header">

                    <span className="theatre-eyebrow">
                        THEATRE MANAGEMENT
                    </span>

                    <h1>Edit Theatre</h1>

                    <p>
                        Update theatre information and location.
                    </p>

                </div>

                <Link
                    to={`/admin/theatres/${theatreId}`}
                    className="theatre-back-link"
                >
                    ← Back
                </Link>

            </div>


            {/* FORM CARD */}
            <div className="theatre-form-card">

                <div className="theatre-form-card-head">

                    <h2>Theatre Information</h2>

                    <p>
                        Update the theatre details and location.
                    </p>

                </div>


                {/* ERROR */}
                {error && (
                    <div
                        className="theatre-alert"
                        role="alert"
                    >
                        {error}
                    </div>
                )}


                <form
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <div className="theatre-form-grid">

                        {/* NAME */}
                        <div className="theatre-form-group full">

                            <label htmlFor="name">
                                Theatre Name{" "}
                                <span className="theatre-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="name"
                                name="name"
                                placeholder="e.g. Bookora Cinemas Hyderabad"
                                value={form.name}
                                onChange={handleChange}
                            />

                        </div>


                        {/* ADDRESS */}
                        <div className="theatre-form-group full">

                            <label htmlFor="address">
                                Address{" "}
                                <span className="theatre-required">
                                    *
                                </span>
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


                        {/* CITY */}
                        <div className="theatre-form-group">

                            <label htmlFor="city">
                                City{" "}
                                <span className="theatre-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="city"
                                name="city"
                                placeholder="Hyderabad"
                                value={form.city}
                                onChange={handleChange}
                            />

                        </div>


                        {/* STATE */}
                        <div className="theatre-form-group">

                            <label htmlFor="state">
                                State{" "}
                                <span className="theatre-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="state"
                                name="state"
                                placeholder="Telangana"
                                value={form.state}
                                onChange={handleChange}
                            />

                        </div>


                        {/* PHONE */}
                        <div className="theatre-form-group">

                            <label htmlFor="phone">
                                Phone Number{" "}
                                <span className="theatre-required">
                                    *
                                </span>
                            </label>

                            <input
                                id="phone"
                                type="tel"
                                name="phone"
                                inputMode="numeric"
                                maxLength={10}
                                placeholder="9876543210"
                                value={form.phone}
                                onChange={handleChange}
                            />

                        </div>


                        {/* PINCODE */}
                        <div className="theatre-form-group">

                            <label htmlFor="pincode">
                                Pincode{" "}
                                <span className="theatre-required">
                                    *
                                </span>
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


                        {/* LOCATION */}
                        <div className="theatre-form-group full">

                            <label>
                                Theatre Location{" "}
                                <span className="theatre-required">
                                    *
                                </span>
                            </label>


                            <div className="theatre-location-summary">

                                <div className="theatre-location-info">

                                    <span className="theatre-location-label">
                                        Coordinates
                                    </span>

                                    <strong
                                        className={
                                            hasLocation
                                                ? ""
                                                : "theatre-location-empty"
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
                                    onClick={() =>
                                        setMapOpen(true)
                                    }
                                >
                                    {hasLocation
                                        ? "Change on map"
                                        : "Choose on map"}
                                </button>

                            </div>

                        </div>

                    </div>


                    {/* FORM ACTIONS */}
                    <div className="theatre-form-actions">

                        <Link
                            to={`/admin/theatres/${theatreId}`}
                            className="theatre-cancel-button"
                        >
                            Cancel
                        </Link>


                        <button
                            type="submit"
                            className="theatre-submit-button"
                            disabled={submitting}
                        >
                            {submitting
                                ? "Saving..."
                                : "Save Changes"}
                        </button>

                    </div>

                </form>

            </div>


            {/* MAP POPUP */}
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

export default EditTheatre;