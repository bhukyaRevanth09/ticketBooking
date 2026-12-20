import { createBrowserRouter } from "react-router-dom";

import NotFound from "../pages/errorPage/NotFound";
import Unauthorized from "../pages/errorPage/Unauthorized";

import PublicRouter from "../routes/PublicRouter";
import AuthRouter from "../routes/AuthRouter";
import AdminRouter from "../routes/AdminRouter";
import managerRouter from '../routes/ManagerRouter'
import UserRouter from "../routes/UserRouter";
const router = createBrowserRouter([
   {
        path: "/unauthorized",
        element: <Unauthorized />,
    },

    PublicRouter,
    AuthRouter,
    UserRouter,
    AdminRouter,
    managerRouter,

    {
        path: "*",
        element: <NotFound />,
    },

]);


export default router;