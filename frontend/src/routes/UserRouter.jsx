// UserRouter.jsx
import { ROLES } from "../constrants/roles";
import UserProfile from "../features/profile/pages/UserProfile";
import ProtectedRoute from "./ProtetedRouter";
import UserLayout from "../layouts/userLayout";


import BookingSuccess from "../features/bookings/pages/BookingSuccess";
import MyBookings from "../features/bookings/pages/MyBookings";


const UserRouter = {
    element: <ProtectedRoute allowedRoles={[ROLES.USER]} />,
    children: [
        {
            element: <UserLayout/>,
            children: [
              
                { path: "profile", element: <UserProfile /> },
                {path:"/booking/success/:bookingId",element:<BookingSuccess />},
                {path:"/bookings",element:<MyBookings/>}
               
                // {path:'help', element:<UserHelp/>}
            ],
        },
    ],
};


export default UserRouter