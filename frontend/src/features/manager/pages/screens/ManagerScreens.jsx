
import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import managerApi from "../../api/managerApi";
import ScreenCard from "./ScreenCard";
import ScreenFormModal from "./ScreenFormModal";
import DeleteScreenModal from "./DeleteScreenModal";
import { ROUTES, FILTERS, normalizeList } from "./Screenconfig";
import "./ManagerScreens.css";

export default function ManagerScreens() {

    const navigate = useNavigate();

    const [theatre, setTheatre] = useState(null);
    const [screens, setScreens] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [toast, setToast] = useState("");
    const [filter, setFilter] = useState("all");
    const [query, setQuery] = useState("");

    // undefined = closed, null = create, object = edit
    const [formScreen, setFormScreen] = useState(undefined);

    const [deleting, setDeleting] = useState(null);
    const [busyId, setBusyId] = useState(null);


    // FETCH SCREENS
    const fetchScreens = useCallback(async (theatreId) => {

        const res = await managerApi.getScreensByTheatreId(theatreId);

        setScreens(normalizeList(res));

    }, []);


    // LOAD THEATRE AND SCREENS
    const load = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const res = await managerApi.getMyTheatre();

            const t = res?.data ?? res;

            setTheatre(t);

            if (t?.id) {
                await fetchScreens(t.id);
            } else {
                setScreens([]);
            }

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Could not load your screens."
            );

        } finally {

            setLoading(false);
        }

    }, [fetchScreens]);


    useEffect(() => {
        load();
    }, [load]);


    // TOAST AUTO DISMISS
    useEffect(() => {

        if (!toast) return;

        const t = setTimeout(() => setToast(""), 3000);

        return () => clearTimeout(t);

    }, [toast]);


    // CREATE / UPDATE SCREEN
    const handleSave = async (payload) => {

        try {

            if (formScreen) {

                await managerApi.updateScreen(
                    theatre.id,
                    formScreen.id,
                    payload
                );

                setToast("Screen updated.");

            } else {

                await managerApi.createScreen(
                    theatre.id,
                    payload
                );

                setToast("Screen created.");
            }

            await fetchScreens(theatre.id);

            setFormScreen(undefined);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Could not save the screen."
            );

            throw err;
        }
    };


    // DELETE SCREEN
    const handleDelete = async () => {

        try {

            await managerApi.deleteScreen(
                theatre.id,
                deleting.id
            );

            setScreens((prev) =>
                prev.filter((s) => s.id !== deleting.id)
            );

            setToast(`${deleting.name} deleted.`);

            setDeleting(null);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Could not delete the screen."
            );
        }
    };


    // TOGGLE SCREEN STATUS
    const handleToggleStatus = async (screen) => {

        const next =
            screen.status === "active"
                ? "inactive"
                : "active";

        setBusyId(screen.id);
        setError("");

        try {

            await managerApi.updateScreenStatus(
                theatre.id,
                screen.id,
                next
            );

            setScreens((prev) =>
                prev.map((s) =>
                    s.id === screen.id
                        ? { ...s, status: next }
                        : s
                )
            );

            setToast(`${screen.name} is now ${next}.`);

        } catch (err) {

            setError(
                err.response?.data?.message ||
                "Could not update the screen status."
            );

        } finally {

            setBusyId(null);
        }
    };


    // SCREEN COUNTS
    const counts = useMemo(() => {

        const active = screens.filter(
            (s) => s.status === "active"
        ).length;

        return {
            total: screens.length,
            active,
            inactive: screens.length - active
        };

    }, [screens]);


    // SEARCH AND FILTER
    const visible = useMemo(() => {

        const q = query.trim().toLowerCase();

        return screens.filter((s) => {

            const matchesFilter =
                filter === "all" || s.status === filter;

            const searchableFields = [
                s.name,
                s.screen_type,
                s.projection_format,
                s.projection_technology,
                s.sound_system
            ];

            const matchesSearch =
                !q ||
                searchableFields.some((value) =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(q)
                );

            return matchesFilter && matchesSearch;

        });

    }, [screens, filter, query]);


    // LOADING STATE
    if (loading) {

        return (
            <section className="ms-page" aria-busy="true">

                <div
                    className="ms-hero ms-skeleton"
                    style={{ height: 140 }}
                />

                <div className="ms-grid">

                    {[1, 2, 3].map((n) => (
                        <div
                            key={n}
                            className="ms-card ms-skeleton"
                            style={{ height: 190 }}
                        />
                    ))}

                </div>

            </section>
        );
    }


    // NO THEATRE STATE
    if (!theatre) {

        return (
            <div className="ms-state">

                {error ? (

                    <div className="ms-error" role="alert">

                        <span>{error}</span>

                        <button onClick={load}>
                            Retry
                        </button>

                    </div>

                ) : (
                    "No theatre is assigned to you yet."
                )}

            </div>
        );
    }


    return (

        <section className="ms-page">

            {/* ERROR */}
            {error && (

                <div className="ms-error" role="alert">

                    <span>{error}</span>

                    <button onClick={() => setError("")}>
                        Dismiss
                    </button>

                </div>
            )}


            {/* HERO */}
            <header className="ms-hero">

                <div>

                    <p className="ms-eyebrow">
                        {theatre.name}
                    </p>

                    <h1>Screens</h1>

                    <p className="ms-hero-sub">
                        Create and manage the screens in your theatre.
                    </p>

                </div>

                <button
                    className="ms-btn ms-btn-gold"
                    onClick={() => setFormScreen(null)}
                >
                    + Add screen
                </button>

            </header>


            {/* STATS */}
            <div className="ms-stats">

                <div className="ms-stat">
                    <span className="ms-stat-value">
                        {counts.total}
                    </span>
                    <span className="ms-stat-label">
                        Total screens
                    </span>
                </div>

                <div className="ms-stat">
                    <span className="ms-stat-value">
                        {counts.active}
                    </span>
                    <span className="ms-stat-label">
                        Active
                    </span>
                </div>

                <div className="ms-stat">
                    <span className="ms-stat-value">
                        {counts.inactive}
                    </span>
                    <span className="ms-stat-label">
                        Inactive
                    </span>
                </div>

            </div>


            {/* TOOLBAR */}
            <div className="ms-toolbar">

                <div
                    className="ms-tabs"
                    role="tablist"
                    aria-label="Filter screens"
                >

                    {FILTERS.map((f) => (

                        <button
                            key={f}
                            role="tab"
                            aria-selected={filter === f}
                            className={`ms-tab ${
                                filter === f ? "is-on" : ""
                            }`}
                            onClick={() => setFilter(f)}
                        >
                            {f[0].toUpperCase() + f.slice(1)}
                        </button>

                    ))}

                </div>


                <input
                    className="ms-search"
                    type="search"
                    placeholder="Search screens..."
                    aria-label="Search screens"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                />

            </div>


            {/* EMPTY STATE */}
            {screens.length === 0 && (

                <div className="ms-empty">

                    <h2>No screens yet</h2>

                    <p>
                        Add your first screen to start setting up seats and shows.
                    </p>

                    <button
                        className="ms-btn ms-btn-primary"
                        onClick={() => setFormScreen(null)}
                    >
                        + Add screen
                    </button>

                </div>
            )}


            {/* NO SEARCH RESULTS */}
            {screens.length > 0 && visible.length === 0 && (

                <div className="ms-state">
                    No screens match your search or filter.
                </div>

            )}


            {/* SCREEN CARDS */}
            <div className="ms-grid">

                {visible.map((s) => (

                    <ScreenCard
                        key={s.id}
                        screen={s}
                        busy={busyId === s.id}
                        onSeats={() => navigate(ROUTES.seats(s.id))}
                        onEdit={() => setFormScreen(s)}
                        onToggleStatus={() => handleToggleStatus(s)}
                        onDelete={() => setDeleting(s)}
                    />

                ))}

            </div>


            {/* SCREEN FORM */}
            {formScreen !== undefined && (

                <ScreenFormModal
                    screen={formScreen}
                    onClose={() => setFormScreen(undefined)}
                    onSubmit={handleSave}
                />

            )}


            {/* DELETE MODAL */}
            {deleting && (

                <DeleteScreenModal
                    screen={deleting}
                    onClose={() => setDeleting(null)}
                    onConfirm={handleDelete}
                />

            )}


            {/* TOAST */}
            {toast && (

                <div className="ms-toast" role="status">
                    {toast}
                </div>

            )}

        </section>
    );
}
