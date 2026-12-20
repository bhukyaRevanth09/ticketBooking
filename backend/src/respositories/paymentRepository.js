
import pool from "../config/db.js";

const paymentRepository = {

    async getBookingForPayment(bookingId, userId) {
       

        try {
            const [rows] = await pool.execute(
                `SELECT id, user_id, total_amount, status, expires_at
                 FROM bookings
                 WHERE id = ? AND user_id = ?`,
                [bookingId, userId]
            );



            return rows[0] || null;

        } catch (error) {
            throw error;
        }
    },


    // Reuse an unpaid order for the same booking.
    async findOpenPaymentByBooking(bookingId) {


        try {
            const [rows] = await pool.execute(
                `SELECT *
                 FROM payments
                 WHERE booking_id = ?
                   AND status = 'created'
                 ORDER BY id DESC
                 LIMIT 1`,
                [bookingId]
            );



            return rows[0] || null;

        } catch (error) {
            console.error("[PAYMENT REPO] findOpenPaymentByBooking ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    async createPayment({ bookingId, orderId, amount, currency }) {
     

        try {
            const [result] = await pool.execute(
                `INSERT INTO payments
                    (booking_id, razorpay_order_id, amount, currency)
                 VALUES (?, ?, ?, ?)`,
                [bookingId, orderId, amount, currency]
            );



            return result.insertId;

        } catch (error) {
            console.error("[PAYMENT REPO] createPayment ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    async findByOrderId(orderId, conn = pool, forUpdate = false) {


        try {
            const [rows] = await conn.execute(
                `SELECT *
                 FROM payments
                 WHERE razorpay_order_id = ?
                 ${forUpdate ? "FOR UPDATE" : ""}`,
                [orderId]
            );



            return rows[0] || null;

        } catch (error) {
            console.error("[PAYMENT REPO] findByOrderId ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    async findByPaymentId(paymentId, conn = pool) {


        try {
            const [rows] = await conn.execute(
                `SELECT *
                 FROM payments
                 WHERE razorpay_payment_id = ?`,
                [paymentId]
            );



            return rows[0] || null;

        } catch (error) {
            console.error("[PAYMENT REPO] findByPaymentId ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    async markCaptured({ id, paymentId, signature, method }, conn) {
    
        try {
            const [result] = await conn.execute(
                `UPDATE payments
                 SET status = 'captured',
                     razorpay_payment_id = ?,
                     razorpay_signature = ?,
                     method = ?,
                     paid_at = NOW()
                 WHERE id = ?`,
                [paymentId, signature, method, id]
            );



            return result.affectedRows;

        } catch (error) {
            console.error("[PAYMENT REPO] markCaptured ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    // Never downgrade a captured payment.
    async markFailed({ orderId, paymentId, reason }) {
    

        try {
            const [result] = await pool.execute(
                `UPDATE payments
                 SET status = 'failed',
                     razorpay_payment_id = COALESCE(?, razorpay_payment_id),
                     failure_reason = ?
                 WHERE razorpay_order_id = ?
                   AND status IN ('created', 'authorized')`,
                [
                    paymentId || null,
                    reason?.slice(0, 255) || null,
                    orderId
                ]
            );



            return result.affectedRows;

        } catch (error) {
            console.error("[PAYMENT REPO] markFailed ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    async markRefunded(paymentId) {


        try {
            const [result] = await pool.execute(
                `UPDATE payments
                 SET status = 'refunded',
                     refunded_at = NOW()
                 WHERE razorpay_payment_id = ?
                   AND status = 'captured'`,
                [paymentId]
            );



            return result.affectedRows;

        } catch (error) {
            console.error("[PAYMENT REPO] markRefunded ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },


    async confirmBooking(bookingId, conn) {


        try {
            const [result] = await conn.execute(
                `UPDATE bookings
                 SET status = 'confirmed'
                 WHERE id = ?
                   AND status = 'pending'`,
                [bookingId]
            );



            return result.affectedRows;

        } catch (error) {
            console.error("[PAYMENT REPO] confirmBooking ERROR:", {
                message: error.message,
                code: error.code,
                sqlMessage: error.sqlMessage
            });

            throw error;
        }
    },

// Get and lock booking status during payment finalization.
    async getBookingStatus(bookingId, conn) {
    const [rows] = await conn.execute(
        `SELECT id, status
         FROM bookings
         WHERE id = ?
         FOR UPDATE`,
        [bookingId]
    );

    return rows[0] || null;
},

// Change held seats to booked after successful payment.
async markSeatsBooked(bookingId, conn) {
    const [result] = await conn.execute(
        `UPDATE booking_seats
         SET seat_status = 'booked'
         WHERE booking_id = ?
           AND seat_status = 'held'`,
        [bookingId]
    );

    

    return result.affectedRows;
}

};

export default paymentRepository;
