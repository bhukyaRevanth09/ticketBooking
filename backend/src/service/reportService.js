import reportRepository from "../respositories/reportRepository.js";
import AppError from "../errors/AppError.js";

// MySQL returns SUM/COUNT as strings
const NUMERIC = ["bookings", "seats_sold", "revenue", "pending", "cancelled",
    "month_bookings", "month_revenue", "total_seats"];

const toNumbers = (row) => Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k, NUMERIC.includes(k) ? Number(v) : v])
);

const ratio = (a, b) => (b ? Number((a / b).toFixed(2)) : 0);

const reportService = {

    async getManagerTheatreId(userId) {
        const theatreId = await reportRepository.findManagerTheatreId(userId);
        if (!theatreId) {
            throw new AppError("No theatre is assigned to you", 403, "THEATRE_NOT_ASSIGNED");
        }
        return theatreId;
    },

    async getSummary(theatreId = null) {
        const { overall, month } = await reportRepository.getSummary(theatreId);
        return { overall: toNumbers(overall), thisMonth: toNumbers(month) };
    },

    async getTheatres() {
        return (await reportRepository.getTheatres()).map(toNumbers);
    },

    async getShows(query, theatreId = null) {
        const page = Math.max(parseInt(query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(query.limit, 10) || 20, 1), 100);
        const period = ["today", "tomorrow", "month"].includes(query.period)
            ? query.period
            : "all";

        const { rows, total } = await reportRepository.getShows({
            theatreId, period, limit, offset: (page - 1) * limit
        });

        const shows = rows.map(toNumbers).map((s) => ({
            ...s,
            occupancy: s.total_seats ? Math.round((s.seats_sold / s.total_seats) * 100) : 0
        }));

        return {
            shows,
            pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }
        };
    },

    async getAnalytics() {
        const { status, trends, top, totals } = await reportRepository.getAnalytics();

        const count = Object.fromEntries(status.map((r) => [r.label, Number(r.total)]));
        const total = Object.values(count).reduce((a, b) => a + b, 0);
        const confirmed = count.confirmed || 0;

        return {
            overview: {
                total,
                confirmed,
                pending: count.pending || 0,
                cancelled: count.cancelled || 0,
                expired: count.expired || 0,
            },
            trends,
            distribution: { ...top, status },
            insights: {
                topMovie: top.movie[0]?.label ?? "-",
                topTheatre: top.theatre[0]?.label ?? "-",
                perDay: ratio(total, totals.days),
                ticketsPerBooking: ratio(totals.tickets, confirmed),
                cancellationRate: ratio((count.cancelled || 0) * 100, total),
                conversionRate: ratio(confirmed * 100, total),
            },
        };
    },
};

export default reportService;