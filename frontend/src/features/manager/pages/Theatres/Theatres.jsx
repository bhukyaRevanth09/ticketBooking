import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import theatreApi from "../api/theatreApi";
import { StateBox } from "./theatreUi";
import { getError, locationLine, mapsUrl, toList } from "./theatreUtils";
import "./Theatres.css";

export default function Theatres() {
    const [theatres, setTheatres] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [city, setCity] = useState("all");

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            setTheatres(toList(await theatreApi.getAllTheatres()));
        } catch (err) {
            setError(getError(err, "Could not load theatres."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const cities = useMemo(
        () => [...new Set(theatres.map((t) => t.city).filter(Boolean))].sort(),
        [theatres]
    );

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return theatres.filter((t) => {
            if (city !== "all" && t.city !== city) return false;
            if (!q) return true;
            return `${t.name} ${t.city} ${t.address} ${t.pincode}`.toLowerCase().includes(q);
        });
    }, [theatres, search, city]);

    const hasFilters = search || city !== "all";

    return (
        <div className="th">
            <header className="th-hero">
                <div className="th-wrap">
                    <h1>Find a theatre</h1>
                    <p>Browse theatres, see what is playing and pick a show time.</p>

                    <div className="th-filters">
                        <input
                            className="th-input th-input--search"
                            type="search"
                            placeholder="Search by name, area or pincode"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            aria-label="Search theatres"
                        />
                        <select
                            className="th-input"
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            aria-label="Filter by city"
                        >
                            <option value="all">All cities</option>
                            {cities.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </header>

            <main className="th-wrap th-main">
                {loading ? (
                    <div className="th-grid" aria-busy="true">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                            <div key={i} className="th-skeleton" />
                        ))}
                    </div>
                ) : error ? (
                    <StateBox
                        title="Theatres didn’t load"
                        message={error}
                        action="Try again"
                        onAction={load}
                    />
                ) : filtered.length === 0 ? (
                    <StateBox
                        title={hasFilters ? "No theatres match your search" : "No theatres yet"}
                        message={
                            hasFilters
                                ? "Try a different name or city."
                                : "Theatres will appear here once they are listed."
                        }
                        action={hasFilters ? "Clear filters" : undefined}
                        onAction={() => {
                            setSearch("");
                            setCity("all");
                        }}
                    />
                ) : (
                    <>
                        <p className="th-count">
                            {filtered.length} {filtered.length === 1 ? "theatre" : "theatres"}
                            {city !== "all" ? ` in ${city}` : ""}
                        </p>

                        <div className="th-grid">
                            {filtered.map((t) => (
                                <article key={t.id} className="th-card">
                                    {locationLine(t) && (
                                        <span className="th-card__place">{locationLine(t)}</span>
                                    )}
                                    <h2>
                                        <Link to={`/theatres/${t.id}`}>{t.name}</Link>
                                    </h2>
                                    <p className="th-card__address">
                                        {[t.address, t.pincode].filter(Boolean).join(" – ")}
                                    </p>
                                    {t.phone && (
                                        <a className="th-card__phone" href={`tel:${t.phone}`}>
                                            {t.phone}
                                        </a>
                                    )}

                                    <div className="th-card__actions">
                                        <Link className="th-btn th-btn--primary" to={`/theatres/${t.id}`}>
                                            View shows
                                        </Link>
                                        <a
                                            className="th-btn th-btn--ghost"
                                            href={mapsUrl(t)}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Directions
                                        </a>
                                    </div>
                                </article>
                            ))}
                        </div>
                    </>
                )}
            </main>
        </div>
    );
}
