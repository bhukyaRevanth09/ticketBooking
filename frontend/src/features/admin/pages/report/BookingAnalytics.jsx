import { useEffect, useState } from "react";
import adminApi from "../../api/adminApi";
import "./AdminBookingReports.css";
import "./BookingAnalytics.css";

const Bars = ({ items }) => {
    if (!items.length) return <p className="br-empty">No bookings yet.</p>;
    const max = Math.max(...items.map((i) => Number(i.total)));
    return (
        <ul className="ba-bars">
            {items.map((item, i) => (
                <li key={i}>
                    <span>{item.label}</span>
                    <i><em style={{ width: `${(item.total / max) * 100}%` }} /></i>
                    <b>{item.total}</b>
                </li>
            ))}
        </ul>
    );
};

const Cards = ({ items }) => (
    <dl className="br-summary">
        {items.map(([name, value]) => (
            <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
            </div>
        ))}
    </dl>
);

const Tabs = ({ title, options, data }) => {
    const [active, setActive] = useState(options[0]);
    return (
        <section className="br-shows ba-section">
            <div className="br-toolbar">
                <h2>{title}</h2>
                <div className="ba-tabs">
                    {options.map((o) => (
                        <button type="button" key={o} aria-pressed={active === o} onClick={() => setActive(o)}>
                            {o[0].toUpperCase() + o.slice(1)}
                        </button>
                    ))}
                </div>
            </div>
            <Bars items={data[active]} />
        </section>
    );
};

const BookingAnalytics = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        adminApi
            .getBookingAnalytics()
            .then((res) => setData(res.data?.data ?? res.data ?? res))
            .catch(() => setError("Could not load booking analytics. Reload the page to try again."));
    }, []);

    if (error) return <div className="br-page"><p className="br-error" role="alert">{error}</p></div>;
    if (!data) return <div className="br-page" role="status">Loading...</div>;

    const { overview, trends, distribution, insights } = data;

    return (
        <div className="br-page">
            <h1>Bookings report</h1>

            <h2 className="br-scope">Overview</h2>
            <Cards items={[
                ["Total", overview.total],
                ["Confirmed", overview.confirmed],
                ["Pending", overview.pending],
                ["Cancelled", overview.cancelled],
                ["Expired", overview.expired],
            ]} />

            <Tabs title="Booking trends" options={["daily", "weekly", "monthly", "yearly"]} data={trends} />
            <Tabs title="Distribution" options={["theatre", "movie", "show", "status"]} data={distribution} />

            <h2 className="br-scope">Insights</h2>
            <Cards items={[
                ["Most booked movie", insights.topMovie],
                ["Top theatre", insights.topTheatre],
            ]} />
            <Cards items={[
                ["Bookings per day", insights.perDay],
                ["Tickets per booking", insights.ticketsPerBooking],
                ["Cancellation", `${insights.cancellationRate}%`],
                ["Conversion", `${insights.conversionRate}%`],
            ]} />
        </div>
    );
};

export default BookingAnalytics;