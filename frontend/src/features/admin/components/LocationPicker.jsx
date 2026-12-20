import { useEffect } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    ZoomControl,
    useMap,
    useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [17.385, 78.4867]; // Hyderabad

// Brand-coloured pin (inline styles, so it never depends on external CSS)
const pinIcon = L.divIcon({
    className: "",
    html: `
        <div style="
            position:relative;
            width:30px;
            height:30px;
            box-sizing:border-box;
            background:#763f4a;
            border:2px solid #ffffff;
            border-radius:50% 50% 50% 0;
            transform:rotate(-45deg);
            box-shadow:0 5px 12px rgba(47,35,27,0.35);
        ">
            <div style="
                position:absolute;
                top:50%;
                left:50%;
                width:10px;
                height:10px;
                margin:-5px 0 0 -5px;
                border-radius:50%;
                background:#ffffff;
            "></div>
        </div>
    `,
    iconSize: [30, 37],
    iconAnchor: [15, 37],
});

// moves the map to the pin, but keeps the zoom if the user already zoomed in
const Recenter = ({ position }) => {
    const map = useMap();

    useEffect(() => {
        if (position) {
            map.setView(position, Math.max(map.getZoom(), 16));
        }
    }, [position, map]);

    return null;
};

const ClickToPlace = ({ onChange }) => {
    useMapEvents({
        click(e) {
            onChange(e.latlng.lat, e.latlng.lng);
        },
    });

    return null;
};

const LocationPicker = ({ latitude, longitude, onChange, height = 320 }) => {
    const position =
        latitude && longitude ? [Number(latitude), Number(longitude)] : null;

    return (
        <MapContainer
            center={position || DEFAULT_CENTER}
            zoom={position ? 17 : 12}
            zoomControl={false}
            className="lpm-map"
            style={{ width: "100%", height }}
        >
            <TileLayer
                attribution="&copy; OpenStreetMap contributors"
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <ZoomControl position="bottomright" />

            <ClickToPlace onChange={onChange} />
            <Recenter position={position} />

            {position && (
                <Marker
                    position={position}
                    icon={pinIcon}
                    draggable
                    eventHandlers={{
                        dragend: (e) => {
                            const { lat, lng } = e.target.getLatLng();
                            onChange(lat, lng);
                        },
                    }}
                />
            )}
        </MapContainer>
    );
};

export default LocationPicker;