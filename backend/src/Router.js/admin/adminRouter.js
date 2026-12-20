import express from "express";

import dashboardRouter from "./dashboardRouter.js";
import managerRouter from "./ManagerRouter.js";
import theatreRouter from "./theatreRouter.js";
import userRouter from "./userRouter.js";
import movieRouter from "./movieRouter.js";
import showRouter from './showRouter.js'

const adminRouter = express.Router();

// Dashboard
adminRouter.use("/dashboard-stats", dashboardRouter);

// Managers
adminRouter.use("/", managerRouter);

// Theatres
adminRouter.use("/theatres", theatreRouter);

// show
adminRouter.use('/shows',showRouter)

// Users
adminRouter.use("/users", userRouter);

// Movies
adminRouter.use("/movies", movieRouter);

export default adminRouter;