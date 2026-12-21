import ManagerLayout from "../layouts/ManagerLayout";

import RoleRoute from "./RoleRoute";
import ProtectedRoute from "./ProtetedRouter";

// File name must match exactly (case-sensitive on Linux builds)
import MyTheatre from "../features/manager/pages/Theatres/myTheatre";

import { ROLES } from "../constrants/roles";
// import ManagerScreens from "../features/manager/pages/Screens/ManagerScreens";
// import ManagerShows from "../features/manager/pages/Shows/ManagerShows";

import UserProfile from "../features/profile/pages/UserProfile";
import ManagerDashboard from "../features/manager/pages/Managerdashboard"


import ManagerScreens from "../features/manager/pages/screens/managerScreens";
import ManagerSeats from "../features/manager/pages/seats/ManagerSeats";
import ManagerShows from "../features/manager/pages/shows/ManagerShows";
import ManagerBooking from "../features/manager/pages/bookings/ManagerBookingReport";
import ShowBookings from "../features/manager/pages/bookings/ShowBookings";

const ManagerRouter = {

    // 1) must be logged in
    path: "/manager",
    element: <ProtectedRoute />,

    children: [
        {
            // 2) must have the THEATRE_MANAGER role
            element: (
                <RoleRoute
                    allowedRoles={[ROLES.THEATRE_MANAGER]}
                />
            ),

            children: [
                {
                    // 3) every manager page renders inside the layout
                  
                    element: <ManagerLayout />,

                    children: [
                        // /manager  (theatre id is read from the saved user)
                        {
                            index: true,
                            element: <ManagerDashboard />,
                        },

                        // /manager/theatres/:theatreId  (theatre id from the URL)
                        {
                            path: "theatre",
                            element: <MyTheatre/>,
                        },

                        // Add more pages here (paths are relative to /manager)
                        { 
                            path: "screens",
                             element: <ManagerScreens /> },
                        { 
                            path: "screens/:screenId/seats",
                             element: <ManagerSeats/>},


                        { path: "shows", element: <ManagerShows /> },

                        {
                            path:"bookings", element :<ManagerBooking/>
                        },
                        {
                            path:"/manager/bookings" , element:<ShowBookings/>
                        },
                  
                           {
                         path:'/manager/profile',
                         element:<UserProfile/>
                       }
                    ],
                },
            ],
        },
    ],
};

export default ManagerRouter;