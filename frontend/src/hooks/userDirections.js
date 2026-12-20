import { useCallback, useMemo, useState } from "react";


// Opens Google Maps directions from the user's current location to the theatre.
// Usage: const { getDirections, canNavigate, error } = useDirections(theatre);
export default function useDirections(theatre) {
  const [error, setError] = useState("");

  const destination = useMemo(() => {
    const lat = Number(theatre?.latitude);
    const lng = Number(theatre?.longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng)) return `${lat},${lng}`;

    // fallback: use the written address if coordinates are missing
    const text = [theatre?.name, theatre?.address, theatre?.city, theatre?.state, theatre?.pincode]
      .filter(Boolean)
      .join(", ");
    return text || null;
  }, [theatre]);

  // travelMode: "driving" | "walking" | "transit" | "bicycling"
  const getDirections = useCallback(
    (travelMode = "driving") => {
      if (!destination) {
        setError("Theatre location is not available.");
        return;
      }
      setError("");

      // No origin given, so Google Maps uses the user's current location itself.
      // This also avoids a permission prompt and popup blockers.
      const url =
        "https://www.google.com/maps/dir/?api=1" +
        `&destination=${encodeURIComponent(destination)}` +
        `&travelmode=${travelMode}`;

      window.open(url, "_blank", "noopener,noreferrer");
    },
    [destination]
  );

  return { getDirections, canNavigate: Boolean(destination), error };
}