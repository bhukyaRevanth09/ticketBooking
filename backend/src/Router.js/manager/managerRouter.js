import express from "express";

import managerAuthRouter from "./managerAuthRouter.js";
import theatreRouter from "./theatreRouter.js";
import screenRouter from "./screenRouter.js";
import seatRouter from "./seatRouter.js";
import showRouter from "./showRouter.js";
import movieRouter from "./movieRouter.js";
import reportManagerRouter from './reportManagerRouter.js'

const managerRouter = express.Router();

// Manager invitation
managerRouter.use("/", managerAuthRouter);

// Theatre
managerRouter.use("/", theatreRouter);

// Screens
managerRouter.use("/", screenRouter);

// Seats
managerRouter.use("/", seatRouter);

// Shows
managerRouter.use("/", showRouter);

// Movies
managerRouter.use("/", movieRouter);

//reports
managerRouter.use("/report",reportManagerRouter)

export default managerRouter;