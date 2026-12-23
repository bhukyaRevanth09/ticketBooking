// src/routes/AdminRouter.jsx

import AdminLayout from "../layouts/AdminLayout";

import RoleRoute from "./RoleRoute";
import ProtectedRoute from "./ProtetedRouter";

import { ROLES } from "../constrants/roles";

// Dashboard
import AdminDashboard from "../features/admin/pages/AdminDashboard";

// Managers
import AdminManagers from "../features/admin/pages/managers/AdminManger";
import CreateManager from "../features/admin/pages/managers/CreateManager";
import ManagerDetails from "../features/admin/pages/managers/managerDetails";

// Theatres
import AdminTheatres from "../features/admin/pages/theatres/AdminTheatres";
import CreateTheatre from "../features/admin/pages/theatres/CreateTheatres";
import EditTheatre from "../features/admin/pages/theatres/EditTheatre";
import TheatreDetails from "../features/admin/pages/theatres/TheatreDetails";

// Users
import AdminUsers from "../features/admin/pages/users/AdminUsers";
import UserDetails from "../features/admin/pages/users/UserDetails";
import UserProfile from "../features/profile/pages/UserProfile";
// Movies
import AdminMovies from "../features/admin/pages/movies/AdminMovies";
import CreateMovie from "../features/admin/pages/movies/CreateMovie";
import EditMovie from "../features/admin/pages/movies/EditMovie";
import MovieDetails from "../features/admin/pages/movies/MovieDetails";

// shows
import AdminShows from "../features/admin/pages/shows/AdminShows";


// reports
import AdminBookingReports from "../features/admin/pages/report/AdminBookingReports";
import BookingAnalytics from "../features/admin/pages/report/BookingAnalytics";

const AdminRouter = {
    path: "/admin",
    element: <ProtectedRoute />,

    children: [
        {
            element: (
                <RoleRoute
                    allowedRoles={[ROLES.SUPER_ADMIN]}
                />
            ),

            children: [
                {
                    element: <AdminLayout />,

                    children: [
                  
                        // DASHBOARD
                  
                        {
                            index: true,
                            element: <AdminDashboard />,
                        },

                  
                        // MANAGERS
                  
                        {
                            path: "managers",
                            element: <AdminManagers />,
                        },
                        {
                            path: "managers/create",
                            element: <CreateManager />,
                        },
                        {
                            path: "managers/:managerId",
                            element: <ManagerDetails />,
                        },

                  
                        // THEATRES
                  
                        {
                            path: "theatres",
                            element: <AdminTheatres />,
                        },
                        {
                            path: "theatres/create",
                            element: <CreateTheatre />,
                        },
                        {
                            path: "theatres/:theatreId",
                            element: <TheatreDetails />,
                        },
                        {
                            path: "theatres/:theatreId/edit",
                            element: <EditTheatre />,
                        },

                  
                        // USERS
                  
                        {
                            path: "users",
                            element: <AdminUsers />,
                        },
                        {
                            path: "users/:userId",
                            element: <UserDetails />,
                        },

                  
                        // MOVIES
                  
                        {
                            path: "movies",
                            element: <AdminMovies />,
                        },
                        {
                            path: "movies/create",
                            element: <CreateMovie />,
                        },
                        {
                            path: "movies/:movieId",
                            element: <MovieDetails />,
                        },
                        {
                            path: "movies/:movieId/edit",
                            element: <EditMovie />,
                        },


                        // SHOWS
                         {
                            path: "shows",
                            element: <AdminShows />,
                          },

                        //  report

                        {
                            path:'bookings',
                            element:<AdminBookingReports/>
                        },
                        {
                            path:'reports',
                            element:<BookingAnalytics/>
                        },
                         {
                         path:'profile',
                         element:<UserProfile/>
                       }
                    ],
                },
            ],
        },
    ],
};

export default AdminRouter;