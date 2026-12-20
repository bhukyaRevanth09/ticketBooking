import { useMemo, useState } from "react";
import MoviePicker from "./MoviePicker";
import {
    conflictMessage,
    findConflict,
    formatDate,
    formatDuration,
    fromMinutes,
    dateKey,
    screenName,
    todayKey,
    toMinutes,
    validate,
} from "./ShowUtils";

const DEFAULT_LANGUAGES = [
    "Telugu",
    "Hindi",
    "English",
    "Tamil",
    "Malayalam",
    "Kannada",
];

export default function ShowForm({
    initial,
    mode,
    saving,
    movies,
    screens,
    shows,
    language,
    excludeId,
    onSubmit,
    onCancel,
}) {
    const [form, setForm] = useState(initial);
    const [errors, setErrors] = useState({});
    // once the manager edits "Ends at" by hand, stop auto-filling it from the movie length
    const [endTouched, setEndTouched] = useState(mode === "edit");

    const languageOptions = Array.isArray(language) && language.length
    ? language
    : DEFAULT_LANGUAGES;

    const moviesById = useMemo(
        () => Object.fromEntries((movies || []).map((m) => [String(m.id), m])),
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
    const slotReady =
        form.screen_id &&
        form.show_date &&
        form.start_time &&
        form.end_time &&
        form.end_time > form.start_time;

    const update = (patch) => {
        setForm((prev) => {
            const next = { ...prev, ...patch };
            if (!endTouched && !("end_time" in patch)) {
                const m = moviesById[String(next.movie_id)];
                if (m?.duration && next.start_time) {
                    const end = toMinutes(next.start_time) + Number(m.duration);
                    next.end_time = end < 24 * 60 ? fromMinutes(end) : "";
                }
            }
            return next;
        });
        setErrors((prev) => {
            const copy = { ...prev, schedule: undefined };
            Object.keys(patch).forEach((k) => delete copy[k]);
            return copy;
        });
    };

    const submit = (e) => {
        e.preventDefault();
        const found = validate(form, { movie, screen, shows, excludeId });
        setErrors(found);
        if (Object.keys(found).length === 0) onSubmit(form);
    };

    const input = (name, label, props = {}) => (
        <label className={`ms-field ${errors[name] ? "ms-field--error" : ""}`}>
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

    return (
        <form className="ms-form" onSubmit={submit} noValidate>
            <div className="ms-form__section">
                <MoviePicker
                    movies={movies}
                    value={form.movie_id}
                    onChange={(id) => update({ movie_id: id })}
                    error={errors.movie_id}
                />

                {movie && (
                    <p className="ms-summary">
                        <b>{movie.title}</b>
                        {movie.duration ? ` · runs ${formatDuration(movie.duration)}` : ""}
                        {movie.release_date
                            ? ` · releases ${formatDate(dateKey(movie.release_date))}`
                            : ""}
                    </p>
                )}
            </div>

            <div className="ms-form__grid">
                <label className={`ms-field ${errors.screen_id ? "ms-field--error" : ""}`}>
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
     
                       {/* set Language */}
                <label className={`ms-field ${errors.language ? "ms-field--error" : ""}`}>
    <span>Language</span>
    <select
        value={form.language || ""}
        onChange={(e) => update({ language: e.target.value })}
    >
        <option value="">Select a language</option>
        {languageOptions.map((l) => (
            <option key={l} value={l}>
                {l}
            </option>
        ))}
    </select>
    {errors.language && <em>{errors.language}</em>}
</label>

                {input("show_date", "Show date", {
                    type: "date",
                    min: mode === "create" ? todayKey() : undefined,
                })}
                {input("price", "Ticket price (₹)", { type: "number", min: 0, step: "0.01" })}
                {input("start_time", "Starts at", { type: "time" })}
                {input("end_time", "Ends at", { type: "time" })}
            </div>

            {(clash || errors.schedule) && (
                <p className="ms-alert ms-alert--error" role="alert">
                    {errors.schedule || conflictMessage(clash, screen)}
                </p>
            )}
            {!clash && !errors.schedule && slotReady && (
                <p className="ms-alert ms-alert--ok">
                    {screen ? screenName(screen) : "This screen"} is free for this slot.
                </p>
            )}

            <footer className="ms-form__foot">
                <button
                    type="button"
                    className="ms-btn ms-btn--ghost"
                    onClick={onCancel}
                    disabled={saving}
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    className="ms-btn ms-btn--primary"
                    disabled={saving || Boolean(clash)}
                >
                    {saving
                        ? "Saving…"
                        : mode === "create"
                        ? "Schedule show"
                        : "Save changes"}
                </button>
            </footer>
        </form>
    );
}