import AuthLayout from "../layouts/AuthLayout";

import Login from "../features/auth/pages/Login";
import Register from "../features/auth/pages/Register";
import VerifyOtp from "../features/auth/pages/VerifyOtp";
import ForgotPassword from "../features/auth/pages/ForgotPassword";
import ResetPassword from "../features/auth/pages/ResetPassword";
import AcceptManagerInvitation from "../features/manager/pages/managerSignup/AcceptManagerInvitation";
import Home from "../pages/Home";

const AuthRouter = {
    path: "/",

    element: <AuthLayout />,

    children: [

        {
            path:'/',
            element:<Home/>
        },
        {
            path: "login",
            element: <Login />,
        },
         {
                           
            path: "/accept-manager-invitation",
            element: <AcceptManagerInvitation />,
        },

        {
            path: "register",
            element: <Register />,
        },

        {
            path: "verify-otp",
            element: <VerifyOtp />,
        },

        {
            path: "forgot-password",
            element: <ForgotPassword />,
        },

        {
            path: "reset-password",
            element: <ResetPassword />,
        },
    ],
};

export default AuthRouter;