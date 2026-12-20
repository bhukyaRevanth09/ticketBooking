import { useMemo, useState } from "react";
import { Poster } from "./ShowUi";
import { MOVIE_STATUS_LABEL, formatDuration } from "./ShowUtils";

const FILTERS = [
    ["all", "All"],
    ["released", "Now showing"],
    ["upcoming", "Upcoming"],
];

// "Telugu,Tamil/English" -> "Telugu, Tamil, English"
const formatLanguages = (language) => {
    if (!language) return "";

    const list = Array.isArray(language)
        ? language
        : String(language).split(/[,/|&]+/);

    return list
        .map((l) => String(l).trim())
        .filter(Boolean)
        .join(", ");
};

export default function MoviePicker({ movies = [], value, onChange, error }) {
    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState("all");

    // managers can only schedule upcoming + released movies
    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return movies
            .filter((m) => m.status !== "inactive")
            .filter((m) => filter === "all" || m.status === filter)
            .filter(
                (m) =>
                    !q ||
                    `${m.title} ${formatLanguages(m.language)} ${m.genre || ""}`
                        .toLowerCase()
                        .includes(q)
            );
    }, [movies, query, filter]);

    return (
        <div className={`sc-picker ${error ? "sc-picker--error" : ""}`}>
            <div className="sc-picker__head">
                <div>
                    <h3>Choose a movie</h3>
                    <p>
                        {visible.length} {visible.length === 1 ? "title" : "titles"} available to
                        schedule
                    </p>
                </div>

                <div className="sc-picker__tools">
                    <input
                        className="sc-search"
                        type="search"
                        placeholder="Search title, language or genre"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        aria-label="Search movies"
                    />
                    <div className="sc-chips" role="group" aria-label="Filter movies">
                        {FILTERS.map(([key, label]) => (
                            <button
                                key={key}
                                type="button"
                                className={`sc-chip ${filter === key ? "sc-chip--on" : ""}`}
                                aria-pressed={filter === key}
                                onClick={() => setFilter(key)}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {visible.length === 0 ? (
                <p className="sc-picker__empty">
                    {movies.length === 0
                        ? "No movies are available to schedule yet."
                        : "No movies match your search."}
                </p>
            ) : (
                <div className="sc-grid">
                    {visible.map((m) => {
                        const selected = String(value) === String(m.id);
                        const languages = formatLanguages(m.language);
                        return (
                            <button
                                key={m.id}
                                type="button"
                                className={`sc-movie ${selected ? "sc-movie--selected" : ""}`}
                                aria-pressed={selected}
                                onClick={() => onChange(m.id)}
                            >
                                <span className="sc-movie__art">
                                    <Poster key={m.poster_url} url={m.poster_url} title={m.title} />
                                    <span className={`sc-tag sc-tag--${m.status}`}>
                                        {MOVIE_STATUS_LABEL[m.status] || m.status}
                                    </span>
                                    {selected && <span className="sc-movie__check">✓</span>}
                                </span>

                                <strong>{m.title}</strong>

                                {languages && (
                                    <small className="sc-movie__lang" title={languages}>
                                        {languages}
                                    </small>
                                )}

                                {m.duration ? (
                                    <small className="sc-movie__time">
                                        {formatDuration(m.duration)}
                                    </small>
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            )}

            {error && <p className="sc-picker__error">{error}</p>}
        </div>
    );
}