// Keeps the user's seat selection safe while they log in or register,
// so they can return to the booking summary exactly where they left.

const KEY = "pendingBooking";

export const savePendingBooking = (booking) => {
    try {
        sessionStorage.setItem(KEY, JSON.stringify(booking));
    } catch {
        // storage full or blocked - router state still works as a fallback
    }
};

export const readPendingBooking = () => {
    try {
        return JSON.parse(sessionStorage.getItem(KEY));
    } catch {
        return null;
    }
};

export const clearPendingBooking = () => {
    try {
        sessionStorage.removeItem(KEY);
    } catch {
        // ignore
    }
};

// Use this in Login (and Register if it logs the user in) after success.
// 1. If the user was sent to login with state.from, go back there.
// 2. Else, if a booking is waiting (e.g. after a register / OTP detour),
//    go to the booking summary.
// 3. Else, use the normal fallback (home or role dashboard).
export const getPostAuthRedirect = (location, fallback = "/") => {
    const from = location.state?.from;

    if (from?.pathname) {
        return {
            to: `${from.pathname}${from.search || ""}`,
            state: from.state
        };
    }

    if (readPendingBooking()) {
        return { to: "/booking/summary", state: undefined };
    }

    return { to: fallback, state: undefined };
};