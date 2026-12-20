export const ROUTES = {
    HOME: "/",

    // Auth
    LOGIN: "/login",
    REGISTER: "/register",
    VERIFY_OTP: "/verify-otp",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",

    // Customer
    MOVIES: "/movies",
    MOVIE_DETAILS: "/movies/:movieId",
    EVENTS: "/events",
    EVENT_DETAILS: "/events/:eventId",
    SHOW: "/shows/:showId",
    SEATS: "/shows/:showId/seats",
    CHECKOUT: "/checkout",
    BOOKINGS: "/bookings",
    BOOKING_DETAILS: "/bookings/:bookingId",
    TICKET: "/ticket/:bookingId",

    // Manager
    MANAGER: "/manager",
    MANAGER_THEATRES: "/manager/theatres",
    MANAGER_SCREENS: "/manager/screens",
    MANAGER_SHOWS: "/manager/shows",

    // Staff
    STAFF: "/staff",

    // Admin
    ADMIN: "/admin",
    ADMIN_USERS: "/admin/users",
    ADMIN_THEATRES: "/admin/theatres",
    ADMIN_MANAGERS: "/admin/managers",
};