// "Gachibowli Road, Hyderabad, Telangana - 500084"
export const buildAddress = (theatre) => {

    const place = [theatre.address, theatre.city, theatre.state]
        .filter(Boolean)
        .join(", ");

    if (!place && !theatre.pincode) return "";

    return theatre.pincode
        ? `${place}${place ? " - " : ""}${theatre.pincode}`
        : place;
};


// opens Google Maps: exact point when we have coordinates, otherwise the address text
export const buildDirectionsUrl = (theatre, address) => {

    const lat = Number(theatre.latitude);
    const lng = Number(theatre.longitude);

    const hasPoint =
        theatre.latitude !== null &&
        theatre.longitude !== null &&
        Number.isFinite(lat) &&
        Number.isFinite(lng);

    const query = hasPoint
        ? `${lat},${lng}`
        : encodeURIComponent(`${theatre.name} ${address}`.trim());

    return `https://www.google.com/maps/search/?api=1&query=${query}`;
};