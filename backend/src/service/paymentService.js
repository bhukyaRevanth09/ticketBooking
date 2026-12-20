import crypto from "crypto";
import razorpay from "../config/razorpay.js";
import db from "../config/db.js";
import paymentRepository from "../respositories/paymentRepository.js";
import AppError from "../errors/AppError.js";

const safeEqual = (a, b) => {
  const x = Buffer.from(a || "", "utf8");
  const y = Buffer.from(b || "", "utf8");
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};

const paymentService = {

async createOrder(bookingId, userId) {




    try {
        // 1. Fetch booking


        const booking = await paymentRepository.getBookingForPayment(
            bookingId,
            userId
        );



        if (!booking) {
            console.error("[SERVICE] Booking not found");
            throw new AppError(
                "Booking not found",
                404,
                "BOOKING_NOT_FOUND"
            );
        }





        // 2. Validate booking
        if (booking.status !== "pending") {
            console.error("[SERVICE] Booking is not pending");

            throw new AppError(
                "Booking is not payable",
                409,
                "BOOKING_NOT_PENDING"
            );
        }

        if (
            booking.expires_at &&
            new Date(booking.expires_at) < new Date()
        ) {
            console.error("[SERVICE] Booking expired");

            throw new AppError(
                "Booking expired, please select seats again",
                410,
                "BOOKING_EXPIRED"
            );
        }

        // 3. Calculate amount
        const amountPaise = Math.round(
            Number(booking.total_amount) * 100
        );



        if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
            throw new AppError(
                "Invalid booking amount",
                400,
                "INVALID_AMOUNT"
            );
        }

        // 4. Check existing order


        const open = await paymentRepository.findOpenPaymentByBooking(
            bookingId
        );



        if (
            open &&
            Math.round(Number(open.amount) * 100) === amountPaise
        ) {



            return {
                orderId: open.razorpay_order_id,
                amount: amountPaise,
                currency: open.currency,
                keyId: process.env.RAZORPAY_KEY_ID
            };
        }

        // 5. Create Razorpay order


        const order = await razorpay.orders.create({
            amount: amountPaise,
            currency: "INR",
            receipt: `booking_${bookingId}`,
            notes: {
                bookingId: String(bookingId),
                userId: String(userId)
            }
        });





        // 6. Save payment


        const paymentId = await paymentRepository.createPayment({
            bookingId,
            orderId: order.id,
            amount: booking.total_amount,
            currency: order.currency
        });





        return {
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId: process.env.RAZORPAY_KEY_ID
        };

  } catch (error) {

    console.error("\n[SERVICE] createOrder failed");

    console.dir(error, { depth: 10 });

    console.error("Error stack:", error?.stack);

    console.error("Razorpay error details:", {
        name: error?.name,
        message: error?.message,
        statusCode: error?.statusCode,
        code: error?.code,
        description: error?.error?.description,
        responseStatus: error?.response?.status,
        responseData: error?.response?.data
    });

    throw error;
}
},


  verifyCheckoutSignature({ razorpay_order_id, razorpay_payment_id, razorpay_signature }) {
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");
    return safeEqual(expected, razorpay_signature);
  },

  verifyWebhookSignature(rawBody, signature) {
    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest("hex");
    return safeEqual(expected, signature);
  },

  // Used by BOTH /verify and the webhook. Safe to call many times.
// Used by BOTH /verify and the webhook.
async finalizeCaptured({
    orderId,
    paymentId,
    signature = null,
    method = null
}) {
    const conn = await db.getConnection();

    try {
        await conn.beginTransaction();

        // 1. Lock payment record.
        const payment = await paymentRepository.findByOrderId(
            orderId,
            conn,
            true
        );

        if (!payment) {
            throw new AppError(
                "Payment not found",
                404,
                "PAYMENT_NOT_FOUND"
            );
        }

        // 2. Mark payment captured only once.
        if (payment.status !== "captured") {
            await paymentRepository.markCaptured(
                {
                    id: payment.id,
                    paymentId,
                    signature,
                    method
                },
                conn
            );
        }

        // 3. Lock the booking row.
        const booking = await paymentRepository.getBookingStatus(
            payment.booking_id,
            conn
        );

        if (!booking) {
            throw new AppError(
                "Booking not found",
                404,
                "BOOKING_NOT_FOUND"
            );
        }

        // 4. Handle booking status.
        if (booking.status === "pending") {
            const confirmed = await paymentRepository.confirmBooking(
                payment.booking_id,
                conn
            );

            if (confirmed !== 1) {
                throw new AppError(
                    "Could not confirm booking",
                    409,
                    "BOOKING_CONFIRMATION_FAILED"
                );
            }
        } else if (booking.status !== "confirmed") {
            // Payment captured, but booking was cancelled or expired.
            await conn.commit();

            console.error(
                `[PAYMENT] Payment captured but booking is ${booking.status}. Refund required.`,
                {
                    bookingId: payment.booking_id,
                    paymentId
                }
            );

            return {
                bookingId: payment.booking_id,
                paymentCaptured: true,
                refundRequired: true,
                bookingStatus: booking.status
            };
        }

        // 5. Mark all held seats as booked.
        await paymentRepository.markSeatsBooked(
            payment.booking_id,
            conn
        );

        // 6. Commit booking + seat + payment changes together.
        await conn.commit();

      

        return {
            bookingId: payment.booking_id,
            paymentCaptured: true,
            bookingStatus: "confirmed",
            alreadyProcessed: payment.status === "captured"
        };

    } catch (error) {
        await conn.rollback();
        throw error;

    } finally {
        conn.release();
    }
},

  async verifyPayment(body) {
    if (!this.verifyCheckoutSignature(body))
      throw new AppError("Invalid payment signature", 400, "INVALID_SIGNATURE");

    return this.finalizeCaptured({
      orderId: body.razorpay_order_id,
      paymentId: body.razorpay_payment_id,
      signature: body.razorpay_signature,
    });
  },

  async handleWebhook(rawBody, signature) {
    if (!this.verifyWebhookSignature(rawBody, signature))
      throw new AppError("Invalid webhook signature", 400, "INVALID_WEBHOOK_SIGNATURE");

    const event = JSON.parse(rawBody.toString("utf8"));

    switch (event.event) {
      case "payment.captured": {
        const p = event.payload.payment.entity;
        await this.finalizeCaptured({ orderId: p.order_id, paymentId: p.id, method: p.method });
        break;
      }
      case "payment.failed": {
        const p = event.payload.payment.entity;
        await paymentRepository.markFailed({
          orderId: p.order_id, paymentId: p.id, reason: p.error_description,
        });
        break;
      }
      case "refund.processed": {
        await paymentRepository.markRefunded(event.payload.refund.entity.payment_id);
        break;
      }
    }
  },

  async refund(paymentId, amountPaise) {
    return razorpay.payments.refund(paymentId, amountPaise ? { amount: amountPaise } : {});
  },
};

export default paymentService;