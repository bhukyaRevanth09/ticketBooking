import managerApi from "../../api/managerApi";
import { CATEGORY_ORDER, toList, toOne } from "./ShowUtils";

// Movies a manager can schedule (GET /manager/movies).
// Inactive movies are hidden later in the picker.
export const fetchMovies = async () => toList(await managerApi.getAllMovies());

// Screens that belong to this manager's theatre.
export const fetchScreens = async (theatreId) =>
    toList(await managerApi.getScreensByTheatreId(theatreId));

// Seat categories of one screen, counted from its real seats (seats.seat_type).
export const fetchScreenCategories = async (theatreId, screenId) => {
    const seats = toList(await managerApi.getSeatsByScreen(theatreId, screenId));

    const counts = new Map();
    seats.forEach((seat) => {
        if (!seat.seat_type) return;
        counts.set(seat.seat_type, (counts.get(seat.seat_type) || 0) + 1);
    });

    const rank = (type) => {
        const i = CATEGORY_ORDER.indexOf(type);
        return i === -1 ? CATEGORY_ORDER.length : i;
    };

    return [...counts.entries()]
        .map(([seat_type, total_seats]) => ({ seat_type, total_seats }))
        .sort((a, b) => rank(a.seat_type) - rank(b.seat_type));
};

// The manager's own theatre id (GET /manager/my-theatre).
// Used when the page is opened on a route without a :theatreId param.
export const fetchMyTheatreId = async () => {
    const body = await managerApi.getMyTheatre();
    const data = Array.isArray(body?.data) ? body.data[0] : toOne(body);
    const theatre = data?.theatre ?? data;
    return theatre?.id ?? theatre?.theatre_id ?? null;
};