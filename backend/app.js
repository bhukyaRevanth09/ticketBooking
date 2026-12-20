import express from 'express';
import cors from 'cors';
import cookieParser from "cookie-parser";


import {errorHandler} from './src/middleware/errorHandler.js'

import authRouter from './src/Router.js/auth/authRouter.js';
import adminRouter from './src/Router.js/admin/adminRouter.js';
import managerRouter from './src/Router.js/manager/managerRouter.js';
import publicRouter from './src/Router.js/public/publicRouter.js';
import paymentRouter from './src/Router.js/payment/paymentRouter.js'
import bookingRouter from './src/Router.js/bookings/bookingRouter.js'




const app = express();

// app.js
app.use("/api/payments/webhook", express.raw({ type: "application/json" }));   // first
app.use(express.json()); 
                                                
app.use(cors({
    origin: 'http://localhost:5173', // Replace with your frontend URL
    credentials: true, // Allow credentials (cookies, authorization headers, etc.)
}));

app.use(cookieParser())

app.use("/api", authRouter);
app.use("/api/bookings", bookingRouter);
app.use("/api/public", publicRouter);
app.use("/api/admin", adminRouter);
app.use("/api/manager", managerRouter);

app.use("/api/payments", paymentRouter);


app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: {
            code: "ROUTE_NOT_FOUND",
            message: `Route ${req.method} ${req.originalUrl} not found`
        }
    })
})



app.use(errorHandler); 

export default app;