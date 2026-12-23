import { useCallback, useEffect, useState } from "react";
import adminApi from "../../api/adminApi";
import "./AdminBookingReports.css";

const MONEY = /revenue|amount|price|sales|collection/i;
const DATE = /_time$|_at$|date/i;
const CARDS = [/revenue|collection|sales|amount/i, /booking/i, /ticket|seat/i, /show/i];

const label = (key) => key.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

const format = (key, value) => {
    if (value === null || value === undefined || value === "") return "-";
    if (MONEY.test(key)) return `₹${Number(value).toLocaleString("en-IN")}`;
    if (DATE.test(key))
        return new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
    return String(value);
};

const flatten = (obj, prefix = "") =>
    Object.entries(obj || {}).flatMap(([key, value]) => {
        if (Array.isArray(value)) return [];
        const name = prefix ? `${prefix}_${key}` : key;
        return value && typeof value === "object" ? flatten(value, name) : [[name, value]];
    });

// One card per topic, in the order of CARDS
const pickCards = (entries) => {
    const usable = entries.filter(
        ([k, v]) =>
            !/cancel|pending|failed|available|_id$/i.test(k) &&
            v !== null && v !== "" && !Number.isNaN(Number(v))
    );
    return CARDS.reduce((picked, pattern) => {
        const match = usable.find(([k]) => pattern.test(k) && !picked.some(([p]) => p === k));
        return match ? [...picked, match] : picked;
    }, []);
};

const toRows = (data) =>
    Array.isArray(data) ? data : Object.values(data || {}).find(Array.isArray) || [];

const theatreName = (t) => t.theatre_name ?? t.name;

const belongsTo = (show, theatre) =>
    show.theatre_id != null
        ? String(show.theatre_id) === String(theatre.theatre_id ?? theatre.id)
        : show.theatre_name === theatreName(theatre);

const theatreKey = (t) => t.theatre_id ?? t.id ?? theatreName(t);

const visibleKeys = (row) =>
    Object.keys(row || {}).filter((k) => k !== "id" && !k.endsWith("_id"));

const AdminBookingReports = () => {
    const [report, setReport] = useState(null);
    const [selectedId, setSelectedId] = useState(null);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [summary, theatres, shows] = await Promise.all([
                adminApi.getReportSummary(),
                adminApi.getTheatreReports(),
                adminApi.getShowReports(),
            ]);
            setReport({
                summary: flatten(summary.data ?? summary).filter(([k]) => k !== "success"),
                theatres: toRows(theatres.data ?? theatres),
                shows: toRows(shows.data ?? shows),
            });
        } catch (err) {
            setError(err.response?.data?.error?.message || "Could not load the report.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    // Stored as an id, so the selection survives a refresh
    const selected = report?.theatres.find((t) => theatreKey(t) === selectedId) ?? null;

    // Cards: overall totals, or the totals of the selected theatre
    const stats = pickCards(
        selected
            ? visibleKeys(selected).map((k) => [k, selected[k]])
            : report?.summary ?? []
    );

    const chooseTheatre = (theatre) => {
        setSelectedId(theatre ? theatreKey(theatre) : null);
        setSearch("");
    };

    const query = search.trim().toLowerCase();
    const shows = (report?.shows ?? []).filter(
        (show) =>
            (!selected || belongsTo(show, selected)) &&
            visibleKeys(show).some((k) => format(k, show[k]).toLowerCase().includes(query))
    );
    const columns = visibleKeys(report?.shows[0]).filter(
        (c) => !(selected && c === "theatre_name")
    );

    return (
        <div className="br-page">
            <header className="br-header">
                <div>
                    <h1>Booking report</h1>
                    <p>Select a theatre to see its shows.</p>
                </div>
                <button type="button" className="br-refresh" onClick={load} disabled={loading}>
                    {loading ? "Loading..." : "Refresh"}
                </button>
            </header>

            {error && (
                <p className="br-error" role="alert">
                    {error} Press Refresh to try again.
                </p>
            )}
            {loading && !report && (
                <div className="br-skeleton" role="status" aria-label="Loading your report">
                    <span /><span /><span /><span />
                </div>
            )}

            {report && (
                <div className={loading ? "br-content is-refreshing" : "br-content"} aria-busy={loading}>
                    <h2 className="br-scope" aria-live="polite">
                        {selected ? `${theatreName(selected)} bookings` : "Overall bookings"}
                    </h2>
                    <dl className="br-summary" key={selected ? theatreName(selected) : "all"}>
                        {stats.map(([key, value]) => (
                            <div key={key}>
                                <dt>{label(key)}</dt>
                                <dd>{format(key, value)}</dd>
                            </div>
                        ))}
                    </dl>

                    <div className="br-body">
                        <nav className="br-theatres" aria-label="Theatres">
                            <button
                                type="button"
                                className={!selected ? "active" : ""}
                                onClick={() => chooseTheatre(null)}
                            >
                                <strong>All theatres</strong>
                            </button>
                            {report.theatres.map((theatre, i) => (
                                <button
                                    type="button"
                                    key={theatre.theatre_id ?? theatre.id ?? i}
                                    className={selected === theatre ? "active" : ""}
                                    aria-pressed={selected === theatre}
                                    onClick={() => chooseTheatre(theatre)}
                                >
                                    <strong>{theatreName(theatre)}</strong>
                                    {visibleKeys(theatre)
                                        .filter((k) => k !== "theatre_name" && k !== "name")
                                        .map((k) => (
                                            <span key={k}>
                                                {label(k)}: <b>{format(k, theatre[k])}</b>
                                            </span>
                                        ))}
                                </button>
                            ))}
                        </nav>

                        <section className="br-shows">
                            <div className="br-toolbar">
                                <h2>
                                    {selected ? theatreName(selected) : "All shows"}{" "}
                                    <small>{shows.length} shows</small>
                                </h2>
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search movie, date or status"
                                    aria-label="Search shows"
                                />
                            </div>

                            {shows.length === 0 ? (
                                <p className="br-empty">
                                    {query ? "No shows match your search." : "No shows to report here yet."}
                                </p>
                            ) : (
                                <div className="br-scroll" key={selectedId ?? "all"}>
                                    <table>
                                        <thead>
                                            <tr>{columns.map((c) => <th key={c}>{label(c)}</th>)}</tr>
                                        </thead>
                                        <tbody>
                                            {shows.map((show, i) => (
                                                <tr key={show.show_id ?? show.id ?? i}>
                                                    {columns.map((c) => (
                                                        <td key={c}>
                                                            {/status/i.test(c) ? (
                                                                <span className="br-badge">{format(c, show[c])}</span>
                                                            ) : (
                                                                format(c, show[c])
                                                            )}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminBookingReports;