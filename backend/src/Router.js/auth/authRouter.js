import express from "express";

import userAuthRouter from "./userAuthRouter.js";
import profileRouter from "./profileRouter.js";

const authRouter = express.Router();


authRouter.use("/", userAuthRouter);
authRouter.use("/profile", profileRouter);

export default authRouter;