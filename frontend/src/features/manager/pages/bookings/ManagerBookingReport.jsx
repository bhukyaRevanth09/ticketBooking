import { useEffect, useState } from "react";
import managerApi from "../../api/managerApi";
import ShowBookings from "./ShowBookings";
import "./ManagerBookingReport.css";

const money = (n = 0) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);


const showTime = (value) =>
    new Date(value.replace(" ", "T")).toLocaleString("en-IN", {
        day: "numeric", month: "short", hour: "numeric", minute: "2-digit"
    });

const errorText = (err) =>
    err.response?.data?.error?.message || "Could not load the report. Please try again.";

const Totals = ({ title, data }) => (
    <section className="mbr-totals">
        <h2>{title}</h2>
        <strong>{money(data.revenue)}</strong>
        <p>{data.bookings} bookings, {data.seats_sold} seats sold</p>
    </section>
);

const ManagerBookingReport = () => {
    const [summary, setSummary] = useState(null);
    const [report, setReport] = useState(null);
    const [period, setPeriod] = useState("today");
    const [page, setPage] = useState(1);
    const [error, setError] = useState("");
    const [reload, setReload] = useState(0);
    const [selected, setSelected] = useState(null);   // show whose bookings are open

    useEffect(() => {
        let ignore = false;
        setError("");

        managerApi.getReportSummary()
            .then((res) => !ignore && setSummary(res.data))
            .catch((err) => !ignore && setError(errorText(err)));

        return () => { ignore = true; };
    }, [reload]);

    useEffect(() => {
        let ignore = false;   // stops an old, slow response replacing a newer one
        setError("");
        const key = `${period}-${page}-${reload}`;

        managerApi.getShowReports({ period, page, limit: 10 })
            .then((res) => !ignore && setReport({ ...res.data, key }))
            .catch((err) => {
                if (ignore) return;
                setReport(null);   // never leave another filter's shows on screen
                setError(errorText(err));
            });

        return () => { ignore = true; };
    }, [period, page, reload]);

    // true while the shows on screen belong to the previous filter or page
    const loading = !error && report?.key !== `${period}-${page}-${reload}`;

    const changePeriod = (value) => {
        setPeriod(value);
        setPage(1);
    };

    return (
        <main className="mbr">
            <header className="mbr-head">
                <h1>Booking report</h1>
                <button onClick={() => setReload((n) => n + 1)}>Refresh</button>
            </header>

            {error && <p className="mbr-error" role="alert">{error}</p>}

            {summary && (
                <>
                    <div className="mbr-summary">
                        <Totals title="This month" data={summary.thisMonth} />
                        <Totals title="Overall" data={summary.overall} />
                    </div>
                </>
            )}

            <div className="mbr-tabs">
                {[["today", "Today"], ["tomorrow", "Tomorrow"], ["month", "This month"], ["all", "All shows"]].map(([value, label]) => (
                    <button key={value} aria-pressed={period === value} onClick={() => changePeriod(value)}>
                        {label}
                    </button>
                ))}
            </div>

            {!report && !error && <p>Loading shows…</p>}

            <div className={`mbr-results ${loading ? "is-loading" : ""}`} aria-busy={loading}>
            <div key={report?.key} className="mbr-fade">
            {report && report.shows.length === 0 && <p>No shows scheduled for this filter.</p>}

            {report && report.shows.length > 0 && (
                <>
                    <div className="mbr-scroll">
                        <table>
                            <thead>
                                <tr>
                                    <th>Show</th><th>Booking</th><th>Bookings</th>
                                    <th>Seats filled</th><th>Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.shows.map((s) => (
                                    <tr key={s.show_id} className="mbr-row" onClick={() => setSelected(s)}>
                                        <td>
                                            <button type="button" className="mbr-link">{s.movie_title}</button>
                                            <small>{showTime(s.start_time)}, {s.screen_name}</small>
                                        </td>
                                        <td>
                                            <span className={`mbr-badge ${s.booking_status}`}>{s.booking_status}</span>
                                        </td>
                                        <td>{s.bookings}</td>
                                        <td>
                                            {s.seats_sold} of {s.total_seats} ({s.occupancy}%)
                                            <span className="mbr-bar">
                                                <span style={{ width: `${Math.min(s.occupancy, 100)}%` }} />
                                            </span>
                                        </td>
                                        <td>{money(s.revenue)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="mbr-pager">
                        <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
                        <span>Page {page} of {report.pagination.totalPages}</span>
                        <button disabled={page >= report.pagination.totalPages} onClick={() => setPage(page + 1)}>Next</button>
                    </div>
                </>
            )}
            </div>
            </div>

            {selected && <ShowBookings show={selected} onClose={() => setSelected(null)} />}
        </main>
    );
};

export default ManagerBookingReport;