import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import LocationPicker from "./LocationPicker";
import "./LocationPicker.css";

const LocationPickerModal = ({
    open,
    latitude,
    longitude,
    addressParts,
    onConfirm,
    onClose,
}) => {
    // draft position: only saved to the form when the admin clicks "Confirm"
    const [coords, setCoords] = useState({ lat: "", lng: "" });
    const [error, setError] = useState("");
    const [searching, setSearching] = useState(false);

    // load the saved position each time the popup opens
    useEffect(() => {
        if (open) {
            setCoords({ lat: latitude || "", lng: longitude || "" });
            setError("");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // close on Escape + lock page scroll while the popup is open
    useEffect(() => {
        if (!open) return;

        const onKey = (e) => {
            if (e.key === "Escape") onClose();
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        document.addEventListener("keydown", onKey);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", onKey);
        };
    }, [open, onClose]);

    if (!open) return null;

    const handlePick = (lat, lng) => {
        setError("");
        setCoords({
            lat: Number(lat).toFixed(7),
            lng: Number(lng).toFixed(7),
        });
    };

    const findFromAddress = async () => {
        const { address = "", city = "", state = "", pincode = "" } =
            addressParts || {};

        if (!address.trim() && !city.trim()) {
            setError("Fill the address and city in the form first.");
            return;
        }

        // try the full address first, then shorter versions
        const attempts = [
            [address, city, state, pincode],
            [address, city, state],
            [city, state, pincode],
            [city, state],
        ].map((parts) =>
            parts
                .map((v) => v.trim())
                .filter(Boolean)
                .join(", ")
        );

        try {
            setSearching(true);
            setError("");

            const tried = new Set();

            for (const q of attempts) {
                if (!q || tried.has(q)) continue;
                tried.add(q);

                const res = await fetch(
                    `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(q)}`
                );
                const data = await res.json();

                if (data.length) {
                    handlePick(parseFloat(data[0].lat), parseFloat(data[0].lon));
                    return;
                }

                // stay under Nominatim's 1 request per second limit
                await new Promise((r) => setTimeout(r, 1100));
            }

            setError("Address not found. Click on the map to place the pin.");
        } catch {
            setError("Unable to search the address. Place the pin on the map.");
        } finally {
            setSearching(false);
        }
    };

    const useMyLocation = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported in this browser.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => handlePick(pos.coords.latitude, pos.coords.longitude),
            () => setError("Unable to get your location. Allow location access."),
            { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
    };

    const hasCoords = coords.lat !== "" && coords.lng !== "";

    return createPortal(
        <div
            className="lpm-overlay"
            onMouseDown={(e) => {
                // close only when the dark backdrop itself is clicked
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div
                className="lpm-dialog"
                role="dialog"
                aria-modal="true"
                aria-label="Choose theatre location"
            >
                <div className="lpm-header">
                    <div>
                        <h3 className="lpm-title">Choose Theatre Location</h3>
                        <p className="lpm-subtitle">
                            Click the map or drag the pin to the exact building.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="lpm-close"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        ×
                    </button>
                </div>

                <div className="lpm-body">
                    {error && (
                        <div className="lpm-alert" role="alert">
                            {error}
                        </div>
                    )}

                    <div className="lpm-toolbar">
                        <button
                            type="button"
                            className="lpm-btn"
                            onClick={findFromAddress}
                            disabled={searching}
                        >
                            {searching ? "Searching..." : "Find from address"}
                        </button>

                        <button
                            type="button"
                            className="lpm-btn"
                            onClick={useMyLocation}
                        >
                            Use my current location
                        </button>
                    </div>

                    <LocationPicker
                        height={380}
                        latitude={coords.lat}
                        longitude={coords.lng}
                        onChange={handlePick}
                    />

                    <div className="lpm-coords">
                        {hasCoords
                            ? `Lat: ${coords.lat}, Lng: ${coords.lng}`
                            : "No position selected yet."}
                    </div>
                </div>

                <div className="lpm-footer">
                    <button type="button" className="lpm-btn" onClick={onClose}>
                        Cancel
                    </button>

                    <button
                        type="button"
                        className="lpm-btn lpm-btn-primary"
                        disabled={!hasCoords}
                        onClick={() => onConfirm(coords.lat, coords.lng)}
                    >
                        Confirm Location
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default LocationPickerModal;