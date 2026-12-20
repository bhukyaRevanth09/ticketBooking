import express from "express";

import movieRouter from "./movieRouter.js";
import theatreRouter from "./theatreRouter.js";
import screenRouter from "./screenRouter.js";
import seatRouter from "./seatRouter.js";
import showRouter from "./showRouter.js";

const publicRouter = express.Router();

publicRouter.use("/movies", movieRouter);
publicRouter.use("/theatres", theatreRouter);
publicRouter.use("/", screenRouter);
publicRouter.use("/", seatRouter);
publicRouter.use("/", showRouter);

export default publicRouter;