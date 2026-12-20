
import paymentService from "../service/paymentService.js";
import asyncHandler from "../middleware/asyncHandler.js";
import AppError from "../errors/AppError.js";

export const createOrder = asyncHandler(async (req, res) => {


    const { bookingId } = req.body;

    if (!bookingId) {
       
        throw new AppError(
            "bookingId is required",
            400,
            "VALIDATION_ERROR"
        );
    }

    const data = await paymentService.createOrder(
        bookingId,
        req.user.id
    );


    res.status(201).json({
        success: true,
        data
    });
});


export const verifyPayment = asyncHandler(async (req, res) => {


    const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
    } = req.body;

    if (
        !razorpay_order_id ||
        !razorpay_payment_id ||
        !razorpay_signature
    ) {
       
        throw new AppError(
            "Missing payment details",
            400,
            "VALIDATION_ERROR"
        );
    }

    const data = await paymentService.verifyPayment(req.body);


    res.json({
        success: true,
        message: "Payment verified",
        data
    });
});


// req.body is a raw Buffer here
export const razorpayWebhook = asyncHandler(async (req, res) => {
   

    await paymentService.handleWebhook(
        req.body,
        req.headers["x-razorpay-signature"]
    );



    res.status(200).json({ received: true });
});
