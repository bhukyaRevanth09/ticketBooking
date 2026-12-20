import "dotenv/config";
import razorpay from "./src/config/razorpay.js";

try {
    
    const order = await razorpay.orders.create({
        amount: 10000, // ₹100 in paise
        currency: "INR",
        receipt: `test_${Date.now()}`
    });



} catch (error) {
throw(error)
}