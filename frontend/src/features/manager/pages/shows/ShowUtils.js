/* ------------------------------------------------------------------ */
/*  CONFIG – adjust these to match your backend                        */
/* ------------------------------------------------------------------ */
// must match the shows.status enum in MySQL
export const STATUSES = ["scheduled", "running", "completed", "cancelled"];

export const STATUS_LABEL = {
    scheduled: "Scheduled",
    running: "Now showing",
    completed: "Completed",
    cancelled: "Cancelled",
};

// movie.status values from the movies table -> label shown to the manager
export const MOVIE_STATUS_LABEL = {
    released: "Now showing",
    upcoming: "Upcoming",
    inactive: "Inactive",
};

// Minutes a screen needs between two shows (cleaning, entry/exit).
// 0 = back-to-back shows are allowed, 15 = keep a 15 minute gap.
export const BUFFER_MIN = 0;

export const EMPTY_FORM = {
    movie_id: "",
    screen_id: "",
    language: "",
    show_date: "",
    start_time: "",
    end_time: "",
    prices: {}, // seat_type -> price (string while typing)
};

// order categories are listed in; unknown seat types go last
export const CATEGORY_ORDER = ["regular", "premium", "recliner"];

export const categoryLabel = (type) =>
    type ? type.charAt(0).toUpperCase() + type.slice(1) : "";

/* ------------------------------------------------------------------ */
/*  API response helpers                                               */
/* ------------------------------------------------------------------ */
export const toList = (body) => {
    const d = body?.data ?? body;
    if (Array.isArray(d)) return d;
    return d?.shows ?? d?.movies ?? d?.screens ?? d?.seats ?? d?.rows ?? [];
};

export const toOne = (body) =>
    body && body.data && !Array.isArray(body.data) ? body.data : body;

export const getError = (err, fallback) =>
    err?.response?.data?.message || err?.message || fallback;

/* ------------------------------------------------------------------ */
/*  Date / time helpers                                                */
/* ------------------------------------------------------------------ */
// shows.start_time / end_time are DATETIME columns. The UI works with a
// show_date plus two clock times, so every show from the API goes through here.
const WALL_CLOCK = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::\d{2})?(?:\.\d+)?$/;
const pad = (n) => String(n).padStart(2, "0");

const splitDateTime = (value) => {
    if (!value) return null;
    const wall = WALL_CLOCK.exec(String(value)); // "2026-10-10 11:00:00" (no timezone shift)
    if (wall) return { date: wall[1], time: wall[2] };
    const d = new Date(value); // ISO with Z / Date object -> browser local time
    if (Number.isNaN(d.getTime())) return null;
    return {
        date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
        time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    };
};

export const normalizeShow = (show) => {
    if (!show || show.show_date) return show; // backend already sends show_date
    const start = splitDateTime(show.start_time);
    const end = splitDateTime(show.end_time);
    if (!start || !end) return show;
    return { ...show, show_date: start.date, start_time: start.time, end_time: end.time };
};

export const dateKey = (v) => (v ? String(v).slice(0, 10) : "");
export const hhmm = (v) => (v ? String(v).slice(0, 5) : "");

export const parseDate = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
};

export const todayKey = () => {
    const n = new Date();
    return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(
        n.getDate()
    ).padStart(2, "0")}`;
};

export const formatDate = (key) =>
    key
        ? parseDate(key).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
          })
        : "";

export const toMinutes = (t) => {
    const [h, m] = hhmm(t).split(":").map(Number);
    return h * 60 + m;
};

export const fromMinutes = (mins) =>
    `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

export const formatTime12 = (t) => {
    if (!t) return "--:--";
    const [h, m] = hhmm(t).split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${suffix}`;
};

export const formatDuration = (mins) => {
    const n = Number(mins);
    if (!n) return "";
    const h = Math.floor(n / 60);
    const m = n % 60;
    return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

export const formatINR = (n) =>
    Number.isFinite(Number(n))
        ? new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency: "INR",
              maximumFractionDigits: 0,
          }).format(Number(n))
        : "–";

export const sumSeats = (categories) =>
    categories.reduce((sum, c) => sum + Number(c.total_seats || 0), 0);

// "₹180 – ₹400" for a list row (falls back to a legacy single price)
export const priceLabel = (show) => {
    const prices = (show.category_prices || [])
        .map((c) => Number(c.price))
        .filter(Number.isFinite);

    if (prices.length) {
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `${formatINR(min)} per ticket` : `${formatINR(min)} – ${formatINR(max)}`;
    }
    if (Number(show.price) > 0) return `${formatINR(show.price)} per ticket`;
    return "Pricing not set";
};

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
export const isValidPrice = (v) =>
    PRICE_PATTERN.test(String(v ?? "").trim()) && Number(v) > 0;

/* ------------------------------------------------------------------ */
/*  Names                                                              */
/* ------------------------------------------------------------------ */
export const movieName = (s) =>
    s.movie_title || s.title || s.movie_name || `Movie #${s.movie_id ?? s.id ?? "–"}`;

export const screenName = (s) =>
    s.screen_name ||
    s.name ||
    s.screen_title ||
    (s.screen_number ? `Screen ${s.screen_number}` : `Screen #${s.screen_id ?? s.id ?? "–"}`);

/* ------------------------------------------------------------------ */
/*  Screen clash check – one screen can't run two shows at once        */
/* ------------------------------------------------------------------ */
export const findConflict = (form, shows, excludeId) => {
    if (!form.screen_id || !form.show_date || !form.start_time || !form.end_time)
        return null;

    const start = toMinutes(form.start_time);
    const end = toMinutes(form.end_time);
    if (end <= start) return null;

    return (
        shows.find(
            (s) =>
                s.id !== excludeId &&
                s.status !== "cancelled" &&
                String(s.screen_id) === String(form.screen_id) &&
                dateKey(s.show_date) === form.show_date &&
                start < toMinutes(s.end_time) + BUFFER_MIN &&
                end + BUFFER_MIN > toMinutes(s.start_time)
        ) || null
    );
};

export const conflictMessage = (conflict, screen) =>
    `${screen ? screenName(screen) : screenName(conflict)} already runs “${movieName(
        conflict
    )}” from ${formatTime12(conflict.start_time)} to ${formatTime12(
        conflict.end_time
    )} on this date. Pick another time or screen.`;



    //  langauage setting 
    export const DEFAULT_LANGUAGES = [
    "Telugu", "Hindi", "English", "Tamil", "Malayalam", "Kannada",
];

// movie.languages = ["Telugu","Hindi"]  OR  movie.language = "Telugu, Hindi"
export function getMovieLanguages(movie) {
    if (!movie) return [];
    const raw = Array.isArray(movie.languages)
        ? movie.languages
        : String(movie.language || "").split(/[,/|]/);
    return raw.map((l) => l.trim()).filter(Boolean);
}

/* ------------------------------------------------------------------ */
/*  Form helpers                                                       */
/* ------------------------------------------------------------------ */
export const validate = (f, { movie, screen, shows, excludeId, categories = [] }) => {
    const e = {};

    if (!f.movie_id) e.movie_id = "Select a movie by clicking its poster.";
    else if (movie?.status === "inactive")
        e.movie_id = "This movie is inactive. Choose another movie.";

    if (!f.screen_id) e.screen_id = "Select a screen.";
     if (!f.language) e.language = "Select the show language";

    if (!f.show_date) e.show_date = "Pick a show date.";
    else if (movie?.release_date && f.show_date < dateKey(movie.release_date))
        e.show_date = `${movie.title} releases on ${formatDate(
            dateKey(movie.release_date)
        )}. Pick that date or later.`;

    if (!f.start_time) e.start_time = "Pick a start time.";
    if (!f.end_time) e.end_time = "Pick an end time.";
    if (f.start_time && f.end_time && f.end_time <= f.start_time)
        e.end_time = "End time must be after the start time.";

    if (f.screen_id) {
        if (categories.length === 0) {
            e.categories =
                "This screen has no seats yet. Add seats before scheduling a show.";
        } else {
            const priceErrors = {};
            categories.forEach((c) => {
                if (!isValidPrice(f.prices?.[c.seat_type]))
                    priceErrors[c.seat_type] = "Enter a price above 0 (max 2 decimals).";
            });
            if (Object.keys(priceErrors).length) e.prices = priceErrors;

            if (categories.some((c) => !Number.isInteger(c.total_seats) || c.total_seats < 1))
                e.categories = "A seat category has an invalid seat count.";

            const capacity = Number(screen?.total_seats) || 0;
            const total = sumSeats(categories);
            if (capacity > 0 && total > capacity)
                e.categories = `The seat layout has ${total} seats but this screen's capacity is ${capacity}. Fix the seats before scheduling.`;
        }
    }
    
    const clash = findConflict(f, shows, excludeId);
    if (clash) e.schedule = conflictMessage(clash, screen);

    return e;
};

const withSeconds = (t) => (t && t.length === 5 ? `${t}:00` : t);

// form values -> request body (seat counts are NOT sent: the server counts the seats itself)
export const buildPayload = (form, categories = []) => ({
    movie_id: Number(form.movie_id),
    screen_id: Number(form.screen_id),
    language:String(form.language),
    show_date: form.show_date,
    start_time: withSeconds(form.start_time),
    end_time: withSeconds(form.end_time),
    category_prices: categories.map((c) => ({
        seat_type: c.seat_type,
        price: Number(form.prices[c.seat_type]),
    })),
});

// show from API -> form values
export const formFromShow = (show) => ({
    movie_id: show.movie_id ?? "",
    screen_id: show.screen_id ?? "",
    show_date: dateKey(show.show_date),
    start_time: hhmm(show.start_time),
    end_time: hhmm(show.end_time),
    prices: Object.fromEntries(
        (show.category_prices || []).map((c) => [c.seat_type, String(c.price)])
    ),
});