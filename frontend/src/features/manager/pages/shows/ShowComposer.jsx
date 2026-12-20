import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import MoviePicker from "./MoviePicker";
import { Poster } from "./ShowUi";
import { fetchScreenCategories } from "./showService";
import {
  
    DEFAULT_LANGUAGES,
    getMovieLanguages,
} from "./ShowUtils";
import {
    categoryLabel,
    conflictMessage,
    dateKey,
    findConflict,
    formatDate,
    formatDuration,
    formatINR,
    formatTime12,
    fromMinutes,
    getError,
    isValidPrice,
    screenName,
    sumSeats,
    todayKey,
    toMinutes,
    validate,
} from "./ShowUtils";
import "./ShowComposer.css";

/* Full-screen workspace used for both "Schedule a show" and "Edit show". */
export default function ShowComposer({
    theatreId,
    initial,
    mode,
    saving,
    movies = [],
    screens = [],
    shows = [],
    excludeId,
    onSubmit,
    onClose,
}) {
    const [form, setForm] = useState(initial);
    const [errors, setErrors] = useState({});
    // once the manager edits "Ends at" by hand, stop auto-filling it from the movie length
  const [endTouched, setEndTouched] = useState(false);

    // seat categories of the selected screen (counted from its real seats)
    const [categories, setCategories] = useState([]);
    const [catState, setCatState] = useState(initial.screen_id ? "loading" : "idle");
    const [catError, setCatError] = useState("");
    const [catTick, setCatTick] = useState(0);

    const moviesById = useMemo(
        () => Object.fromEntries(movies.map((m) => [String(m.id), m])),
        [movies]
    );
    const screensById = useMemo(
        () => Object.fromEntries(screens.map((s) => [String(s.id), s])),
        [screens]
    );



    const movie = moviesById[String(form.movie_id)];
    const screen = screensById[String(form.screen_id)];
    const clash = useMemo(
        () => findConflict(form, shows, excludeId),
        [form, shows, excludeId]
    );
    const slotReady = Boolean(
        form.screen_id &&
            form.show_date &&
            form.start_time &&
            form.end_time &&
            form.end_time > form.start_time
    );


        const languageOptions = useMemo(() => {
    const list = getMovieLanguages(movie);
    return list.length ? list : DEFAULT_LANGUAGES;
}, [movie]);  
 
    const totalSeats = sumSeats(categories);
    const capacity = Number(screen?.total_seats) || 0;
    const overCapacity = capacity > 0 && totalSeats > capacity;
    const allPriced =
        categories.length > 0 && categories.every((c) => isValidPrice(form.prices?.[c.seat_type]));
    const fullHouse = allPriced
        ? categories.reduce((sum, c) => sum + c.total_seats * Number(form.prices[c.seat_type]), 0)
        : 0;
    const priceRange = (() => {
        if (!allPriced) return "";
        const list = categories.map((c) => Number(form.prices[c.seat_type]));
        const min = Math.min(...list);
        const max = Math.max(...list);
        return min === max ? formatINR(min) : `${formatINR(min)} – ${formatINR(max)}`;
    })();

    /* Esc closes, page behind stops scrolling */
    useEffect(() => {
        const onKey = (e) => e.key === "Escape" && !saving && onClose();
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [onClose, saving]);

    /* load the seat categories whenever the screen changes */
    useEffect(() => {
        if (!form.screen_id) {
            setCategories([]);
            setCatState("idle");
            return undefined;
        }

        let ignore = false;
        setCatState("loading");

        fetchScreenCategories(theatreId, form.screen_id)
            .then((list) => {
                if (ignore) return;
                setCategories(list);
                setCatState("ready");
                // keep prices already typed for categories that still exist
                setForm((p) => ({
                    ...p,
                    
                    prices: Object.fromEntries(
                        list
                            .filter((c) => p.prices?.[c.seat_type] !== undefined)
                            .map((c) => [c.seat_type, p.prices[c.seat_type]])
                    ),
                }));
            })
            .catch((err) => {
                if (ignore) return;
                setCategories([]);
                setCatError(getError(err, "Could not load the seat categories."));
                setCatState("error");
            });

        return () => {
            ignore = true;
        };
    }, [theatreId, form.screen_id, catTick]);

const update = (patch) => {
    // picking a movie is an explicit action, so allow auto-calculation again
    if ("movie_id" in patch) setEndTouched(false);

    setForm((prev) => {
        const next = { ...prev, ...patch };

        // keep language valid for the selected movie
        if ("movie_id" in patch) {
            const list = getMovieLanguages(moviesById[String(next.movie_id)]);
            if (list.length === 1) next.language = list[0];
            else if (list.length > 1 && !list.includes(prev.language)) next.language = "";
        }

        if (!("end_time" in patch)) {
            const movieChanged =
                "movie_id" in patch &&
                String(patch.movie_id) !== String(prev.movie_id);
            const startChanged =
                "start_time" in patch && patch.start_time !== prev.start_time;

            // recalculate only when the movie or start time really changed
            if (movieChanged || (startChanged && !endTouched)) {
                const m = moviesById[String(next.movie_id)];
                if (m?.duration && next.start_time) {
                    const end = toMinutes(next.start_time) + Number(m.duration);
                    next.end_time = end < 24 * 60 ? fromMinutes(end) : "";
                }
            }
        }
        return next;
    });

    setErrors((prev) => {
        const copy = { ...prev, schedule: undefined };

        Object.keys(patch).forEach((k) => delete copy[k]);
        if ("screen_id" in patch) {
            delete copy.categories;
            delete copy.prices;
        }
        return copy;
    });
};
    const setPrice = (type, value) => {
        setForm((prev) => ({ ...prev, prices: { ...prev.prices, [type]: value } }));
        setErrors((prev) => {
            if (!prev.prices?.[type]) return prev;
            const prices = { ...prev.prices };
            delete prices[type];
            return { ...prev, prices: Object.keys(prices).length ? prices : undefined };
        });
    };

    const submit = (e) => {
        e.preventDefault();
        const found = validate(form, { movie, screen, shows, excludeId, categories });


        if (form.screen_id && catState !== "ready") {
            delete found.prices;
            found.categories =
                catState === "loading"
                    ? "Seat categories are still loading."
                    : "Seat categories could not be loaded. Retry before saving.";
        }

        setErrors(found);
        if (Object.keys(found).length === 0) onSubmit(form, categories);
    };

    const field = (name, label, props = {}) => (
        <label className={`sc-field ${errors[name] ? "sc-field--error" : ""}`}>
            <span>{label}</span>
            <input
                value={form[name]}
                onChange={(e) => {
                    if (name === "end_time") setEndTouched(true);
                    update({ [name]: e.target.value });
                }}
                {...props}
            />
            {errors[name] && <em>{errors[name]}</em>}
        </label>
    );

    const title = mode === "create" ? "Schedule a show" : "Edit show";
    const movieMeta = movie
        ? [movie.certificate, movie.language, movie.genre, formatDuration(movie.duration)]
              .filter(Boolean)
              .join(" · ")
        : "";

    return createPortal(
        <div className="sc" role="dialog" aria-modal="true" aria-label={title}>
            <header className="sc-top">
                <div>
                    <h2>{title}</h2>
                    <p>
                        {mode === "create"
                            ? "Pick a movie, then set the screen, timing and seat prices."
                            : "Change the movie, screen, timing or seat prices for this show."}
                    </p>
                </div>
                <button
                    type="button"
                    className="sc-close"
                    onClick={onClose}
                    disabled={saving}
                    aria-label="Close"
                >
                    Close <kbd>Esc</kbd>
                </button>
            </header>

            <div className="sc-body">
                <section className="sc-stage" aria-label="Movies">
                    <MoviePicker
                        movies={movies}
                        value={form.movie_id}
                        onChange={(id) => update({ movie_id: id })}
                        error={errors.movie_id}
                    />
                </section>

                <form className="sc-panel" onSubmit={submit} noValidate>
                    <div className="sc-panel__scroll">
                        {movie ? (
                            <div
                                className="sc-pick"
                                style={
                                    movie.banner_url
                                        ? { backgroundImage: `url(${JSON.stringify(movie.banner_url)})` }
                                        : undefined
                                }
                            >
                                <Poster
                                    key={movie.poster_url}
                                    url={movie.poster_url}
                                    title={movie.title}
                                />
                                <div className="sc-pick__text">
                                    <h3>{movie.title}</h3>
                                    {movieMeta && <p>{movieMeta}</p>}
                                    {movie.release_date && (
                                        <p>Releases {formatDate(dateKey(movie.release_date))}</p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="sc-pick sc-pick--empty">
                                <p>Select a poster to see the movie here.</p>
                            </div>
                        )}

                        <h3 className="sc-section">Screen and timing</h3>

                        <label className={`sc-field ${errors.screen_id ? "sc-field--error" : ""}`}>
                            <span>Screen</span>
                            <select
                                value={form.screen_id}
                                onChange={(e) => update({ screen_id: e.target.value })}
                            >
                                <option value="">Select a screen</option>
                                {screens.map((s) => (
                                    <option
                                        key={s.id}
                                        value={s.id}
                                        disabled={s.status === "inactive"}
                                    >
                                        {screenName(s)}
                                        {s.status === "inactive" ? " (inactive)" : ""}
                                    </option>
                                ))}
                            </select>
                            {errors.screen_id && <em>{errors.screen_id}</em>}
                        </label>
                         <label className={`sc-field ${errors.language ? "sc-field--error" : ""}`}>
    <span>Show language</span>
    <select
        value={form.language || ""}
        onChange={(e) => update({ language: e.target.value })}
    >
        <option value="">Select a language</option>
        {languageOptions.map((l) => (
            <option key={l} value={l}>{l}</option>
        ))}
    </select>
    {errors.language && <em>{errors.language}</em>}
</label>


                     
{screen && (
  <dl className="sc-specs" aria-label="Screen specifications">
    <div>
      <dt>Screen</dt>
      <dd>{screenName(screen)}</dd>
    </div>

    <div>
      <dt>Screen type</dt>
      <dd>{screen.screen_type?.toUpperCase() || "–"}</dd>
    </div>

    <div>
      <dt>Projection format</dt>
      <dd>{screen.projection_format?.toUpperCase() || "–"}</dd>
    </div>

    <div>
      <dt>Projection technology</dt>
      <dd>
        {screen.projection_technology === "imax_laser"
          ? "IMAX Laser"
          : screen.projection_technology?.toUpperCase() || "–"}
      </dd>
    </div>

    <div>
      <dt>Sound system</dt>
      <dd>{screen.sound_system || "–"}</dd>
    </div>

    <div className="sc-specs__wide">
      <dt>Seat capacity</dt>
      <dd>{capacity ? `${capacity} seats` : "–"}</dd>
    </div>
  </dl>
)}


                        {field("show_date", "Show date", {
                            type: "date",
                            min: mode === "create" ? todayKey() : undefined,
                        })}

                        <div className="sc-row">
                            {field("start_time", "Starts at", { type: "time" })}
                            {field("end_time", "Ends at", { type: "time" })}
                        </div>

                        {(clash || errors.schedule) && (
                            <p className="sc-alert sc-alert--error" role="alert">
                                {errors.schedule || conflictMessage(clash, screen)}
                            </p>
                        )}
                        {!clash && !errors.schedule && slotReady && (
                            <p className="sc-alert sc-alert--ok">
                                {screen ? screenName(screen) : "This screen"} is free for this
                                slot.
                            </p>
                        )}

                        <h3 className="sc-section">Seat pricing</h3>

                        {!form.screen_id && (
                            <p className="sc-hint">
                                Select a screen to see its seat categories.
                            </p>
                        )}
                        {form.screen_id && catState === "loading" && (
                            <p className="sc-hint">Loading seat categories…</p>
                        )}
                        {form.screen_id && catState === "error" && (
                            <p className="sc-alert sc-alert--error" role="alert">
                                {catError}{" "}
                                <button
                                    type="button"
                                    className="sc-link"
                                    onClick={() => setCatTick((t) => t + 1)}
                                >
                                    Retry
                                </button>
                            </p>
                        )}
                        {form.screen_id && catState === "ready" && categories.length === 0 && (
                            <p className="sc-alert sc-alert--error" role="alert">
                                This screen has no seats yet. Add seats in Manage Seats before
                                scheduling a show.
                            </p>
                        )}

                        {catState === "ready" && categories.length > 0 && (
                            <>
                                <ul className="sc-cats">
                                    {categories.map((c) => {
                                        const err = errors.prices?.[c.seat_type];
                                        return (
                                            <li key={c.seat_type} className="sc-cat">
                                                <div className="sc-cat__name">
                                                    <b>{categoryLabel(c.seat_type)}</b>
                                                    <small>
                                                        {c.total_seats}{" "}
                                                        {c.total_seats === 1 ? "seat" : "seats"}
                                                    </small>
                                                </div>
                                                <label
                                                    className={`sc-cat__price ${
                                                        err ? "sc-field--error" : ""
                                                    }`}
                                                >
                                                    <span className="sc-sr">
                                                        Price per {categoryLabel(c.seat_type)} seat
                                                    </span>
                                                    <span className="sc-money">
                                                        <i aria-hidden="true">₹</i>
                                                        <input
                                                            inputMode="decimal"
                                                            placeholder="0"
                                                            value={form.prices?.[c.seat_type] ?? ""}
                                                            onChange={(e) =>
                                                                setPrice(c.seat_type, e.target.value)
                                                            }
                                                        />
                                                    </span>
                                                    {err && <em>{err}</em>}
                                                </label>
                                            </li>
                                        );
                                    })}
                                </ul>

                                <div className="sc-total">
                                    <span>Total seats</span>
                                    <b>
                                        {totalSeats}
                                        {capacity ? ` of ${capacity}` : ""}
                                    </b>
                                    {allPriced && (
                                        <>
                                            <span>Full-house sales</span>
                                            <b>{formatINR(fullHouse)}</b>
                                        </>
                                    )}
                                </div>

                                {overCapacity && !errors.categories && (
                                    <p className="sc-alert sc-alert--error" role="alert">
                                        The seat layout has {totalSeats} seats but this screen's
                                        capacity is {capacity}. Fix the seats before scheduling.
                                    </p>
                                )}
                            </>
                        )}

                        {errors.categories && (
                            <p className="sc-alert sc-alert--error" role="alert">
                                {errors.categories}
                            </p>
                        )}

                        {movie && slotReady && !clash && (
                            <div className="sc-stub">
                                <b>{movie.title}</b>
                                <span>
                                    {screen ? `${screenName(screen)} · ` : ""}
                                    {formatDate(form.show_date)}
                                </span>
                                <span>
                                    {formatTime12(form.start_time)} – {formatTime12(form.end_time)}
                                    {priceRange ? ` · ${priceRange}` : ""}
                                </span>
                            </div>
                        )}
                    </div>

                    <footer className="sc-panel__foot">
                        <button
                            type="button"
                            className="sc-btn sc-btn--ghost"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="sc-btn sc-btn--primary"
                            disabled={saving || Boolean(clash) || catState === "loading"}
                        >
                            {saving
                                ? "Saving…"
                                : mode === "create"
                                ? "Schedule show"
                                : "Save changes"}
                        </button>
                    </footer>
                </form>
            </div>
        </div>,
        document.body
    );
}