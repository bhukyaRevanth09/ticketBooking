export const ROLES = {
    SUPER_ADMIN: 1,
    THEATRE_MANAGER: 2,
    EVENT_MANAGER: 3,
    USER: 4,
};

export const ROLE_NAMES = {
    [ROLES.SUPER_ADMIN]: "SUPER_ADMIN",
    [ROLES.THEATRE_MANAGER]: "THEATRE_MANAGER",
    [ROLES.EVENT_MANAGER]: "EVENT_MANAGER",
    [ROLES.USER]: "USER",
};

export const ROLE_DASHBOARDS = {
    [ROLES.SUPER_ADMIN]: "/admin",
    [ROLES.THEATRE_MANAGER]: "/manager",
    [ROLES.EVENT_MANAGER]: "/event-manager",
    [ROLES.USER]: "/",
};

export const PERMISSIONS = {
    // Theatre
    THEATRE_CREATE: 1,
    THEATRE_READ: 2,
    THEATRE_UPDATE: 3,
    THEATRE_DELETE: 4,

    // Movie
    MOVIE_CREATE: 5,
    MOVIE_READ: 6,
    MOVIE_UPDATE: 7,
    MOVIE_DELETE: 8,

    // Screen
    SCREEN_CREATE: 9,
    SCREEN_READ: 10,
    SCREEN_UPDATE: 11,
    SCREEN_DELETE: 12,

    // Show
    SHOW_CREATE: 13,
    SHOW_READ: 14,
    SHOW_UPDATE: 15,
    SHOW_DELETE: 16,

    // Event
    EVENT_CREATE: 17,
    EVENT_READ: 18,
    EVENT_UPDATE: 19,
    EVENT_DELETE: 20,

    // Booking
    BOOKING_CREATE: 21,
    BOOKING_READ: 22,
    BOOKING_UPDATE: 23,
    BOOKING_CANCEL: 24,

    // User
    USER_CREATE: 25,
    USER_READ: 26,
    USER_UPDATE: 27,
    USER_DELETE: 28,

    // Report
    REPORT_READ: 29,
    REPORT_EXPORT: 30,

    // Manager
    MANAGER_CREATE: 31,
    MANAGER_READ: 32,
    MANAGER_UPDATE: 33,
    MANAGER_DELETE: 34,

    // Seat
     SEAT_CREATE: 70,
    SEAT_READ: 71,
    SEAT_UPDATE: 72,
    SEAT_DELETE: 73
};