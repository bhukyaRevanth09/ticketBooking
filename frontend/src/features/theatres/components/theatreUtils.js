
/* ------------------------------------------------------------------ */
/* API response helpers                                                */
/* ------------------------------------------------------------------ */

export const toList = (body) => {
    const d = body?.data ?? body;

    if (Array.isArray(d)) return d;

    return d?.theatres ?? d?.screens ?? d?.shows ?? d?.movies ?? d?.rows ?? [];
};

export const toOne = (body) => {
    const d = body?.data ?? body;
    return d?.theatre ?? d;
};

export const getError = (err, fallback) =>
    err?.response?.data?.error?.message ||
    err?.response?.data?.message ||
    err?.message ||
    fallback;


/* ------------------------------------------------------------------ */
/* Date / time / money                                                 */
/* ------------------------------------------------------------------ */

const pad = (n) => String(n).padStart(2, "0");

const WALL_CLOCK = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::\d{2})?(?:\.\d+)?$/;

// "2026-10-10 11:00:00" or ISO string / Date -> { date, time }
export const splitDateTime = (value) => {
    if (!value) return null;

    const wall = WALL_CLOCK.exec(String(value));

    if (wall) {
        return { date: wall[1], time: wall[2] };
    }

    const d = new Date(value);

    if (Number.isNaN(d.getTime())) return null;

    return {
        date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
        time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    };
};

export const parseDateKey = (key) => {
    const [y, m, d] = key.split("-").map(Number);
    return new Date(y, m - 1, d);
};

export const todayKey = () => {
    const n = new Date();

    return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
};

export const formatTime12 = (time) => {
    if (!time) return "--:--";

    const [h, m] = time.split(":").map(Number);

    return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
};

export const formatDuration = (mins) => {
    const n = Number(mins);

    if (!n) return "";

    const h = Math.floor(n / 60);
    const m = n % 60;

    return h ? `${h}h${m ? ` ${m}m` : ""}` : `${m}m`;
};

export const formatINR = (n) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(Number(n));


/* ------------------------------------------------------------------ */
/* Theatre helpers                                                     */
/* ------------------------------------------------------------------ */

// "Hyderabad", "hyderabad " and "HYDERABAD" are the same city
export const cityKey = (city) =>
    String(city ?? "").trim().replace(/\s+/g, " ").toLowerCase();

export const cityLabel = (key) =>
    key.replace(/(^|\s)(\S)/g, (_, space, ch) => space + ch.toUpperCase());

export const locationLine = (t) =>
    [t.city, t.state].filter(Boolean).join(", ");

export const mapsUrl = (t) => {
    const lat = Number(t.latitude);
    const lng = Number(t.longitude);

    const query =
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        (lat || lng)
            ? `${lat},${lng}`
            : [t.name, t.address, t.city, t.pincode]
                .filter(Boolean)
                .join(", ");

    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};


/* ------------------------------------------------------------------ */
/* Screen display helpers                                              */
/* ------------------------------------------------------------------ */

export const formatScreenType = (value) => {
    const labels = {
        standard: "Standard",
        imax: "IMAX",
        "4dx": "4DX",
        screenx: "ScreenX",
    };

    return labels[value] || value || "";
};

export const formatProjectionFormat = (value) =>
    value ? value.toUpperCase() : "";

export const formatProjectionTechnology = (value) => {
    const labels = {
        digital: "Digital",
        laser: "Laser",
        imax_laser: "IMAX Laser",
    };

    return labels[value] || value || "";
};


/* ------------------------------------------------------------------ */
/* Shows: accepts flat shows OR movies containing a shows array       */
/* ------------------------------------------------------------------ */

export const priceFrom = (show) => {
    const prices = (show.category_prices || [])
        .map((c) => Number(c.price))
        .filter(Number.isFinite);

    if (prices.length) return Math.min(...prices);

    return Number(show.price) > 0 ? Number(show.price) : null;
};

const flattenShows = (body) => {
    const flat = [];

    toList(body).forEach((item) => {
        if (Array.isArray(item.shows)) {
            item.shows.forEach((s) =>
                flat.push({
                    ...s,
                    movie_id: s.movie_id ?? item.movie_id ?? item.id,
                    movie_title: s.movie_title ?? item.movie_title ?? item.title,
                    poster_url: s.poster_url ?? item.poster_url,
                    language: s.language ?? item.language,
                    duration: s.duration ?? item.duration,
                    certificate: s.certificate ?? item.certificate,
                    genre: s.genre ?? item.genre,
                })
            );
        } else {
            flat.push(item);
        }
    });

    return flat;
};

export const groupShowsByDay = (body) => {
    const days = new Map();

    flattenShows(body).forEach((raw) => {
        if (raw.status === "cancelled") return;

        const start = raw.show_date
            ? {
                date: String(raw.show_date).slice(0, 10),
                time: String(raw.start_time).slice(0, 5),
            }
            : splitDateTime(raw.start_time);

        if (!start) return;

        const movieKey = String(raw.movie_id ?? raw.movie_title);

        if (!days.has(start.date)) {
            days.set(start.date, new Map());
        }

        const movies = days.get(start.date);

        if (!movies.has(movieKey)) {
            movies.set(movieKey, {
                id: raw.movie_id,
                title: raw.movie_title || raw.title || "Untitled",
                poster_url: raw.poster_url || raw.movie_poster,
                language: raw.language,
                duration: raw.duration,
                certificate: raw.certificate,
                genre: raw.genre,
                shows: [],
            });
        }

        movies.get(movieKey).shows.push({
            id: raw.id,
            date: start.date,
            time: start.time,
            screen: raw.screen_name,
            price: priceFrom(raw),
        });
    });

    return [...days.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, movies]) => ({
            key,
            movies: [...movies.values()]
                .map((m) => ({
                    ...m,
                    shows: m.shows.sort((a, b) =>
                        a.time.localeCompare(b.time)
                    ),
                }))
                .sort((a, b) => a.title.localeCompare(b.title)),
        }));
};

// Has this show already started?
export const hasStarted = (date, time) => {
    const [y, mo, d] = date.split("-").map(Number);
    const [h, mi] = time.split(":").map(Number);

    return new Date(y, mo - 1, d, h, mi).getTime() < Date.now();
};


/* ------------------------------------------------------------------ */
/* Theatres showing a movie                                            */
/* ------------------------------------------------------------------ */

export const seatSelectionPath = (showId) => `/shows/${showId}/seats`;

export const PHASE_LABEL = {
    booking: "Booking open",
    running: "Running",
    completed: "Completed",
};

const toMs = (p) => {
    const [y, m, d] = p.date.split("-").map(Number);
    const [h, mi] = p.time.split(":").map(Number);

    return new Date(y, m - 1, d, h, mi).getTime();
};

// The backend sends phase; this is a fallback based on show times
const phaseOf = (status, start, end) => {
    const now = Date.now();

    const endMs = end
        ? toMs(end)
        : toMs(start) + 3 * 3600e3;

    if (status === "completed") return "completed";

    if (status === "running") {
        return endMs <= now ? "completed" : "running";
    }

    if (endMs <= now) return "completed";

    if (toMs(start) <= now) return "running";

    return "booking";
};

/*
GET /movies/:movieId/theatres

Expected:
{
    data: {
        movie: {...},
        theatres: [
            {
                ...,
                shows: [...]
            }
        ]
    }
}

Every show gets:
date, time, price, phase and separate screen specifications.
*/

export const prepareMovieTheatres = (body) => {
    const data = body?.data ?? body;

    const movie = Array.isArray(data)
        ? null
        : data?.movie ?? null;

    const rawTheatres = Array.isArray(data)
        ? data
        : data?.theatres ?? [];

    const theatres = rawTheatres
        .map((t) => ({
            ...t,

            id: t.id ?? t.theatre_id,
            name: t.name ?? t.theatre_name ?? "Theatre",

            shows: (t.shows || [])
                .filter((s) => s.status !== "cancelled")
                .map((s) => {
                    const start = s.show_date
                        ? {
                            date: String(s.show_date).slice(0, 10),
                            time: String(s.start_time).slice(0, 5),
                        }
                        : splitDateTime(s.start_time);

                    if (!start) return null;

                    const end = s.show_date
                        ? null
                        : splitDateTime(s.end_time);

                    return {
                        id: s.id ?? s.show_id,

                        date: start.date,
                        time: start.time,

                        phase: PHASE_LABEL[s.phase]
                            ? s.phase
                            : phaseOf(s.status, start, end),

                        language: s.language || "",

                        screen: s.screen_name || "",

                        screen_type: s.screen_type || "",

                        projection_format: s.projection_format || "",

                        projection_technology: s.projection_technology || "",

                        sound_system: s.sound_system || "",

                        price: priceFrom(s),
                    };
                })
                .filter(Boolean)
                .sort((a, b) =>
                    `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
                ),
        }))
        .filter((t) => t.shows.length > 0);

    return { movie, theatres };
};
