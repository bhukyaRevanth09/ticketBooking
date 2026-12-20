
import PublicRoleRoute from "./PublicRoleRoute";

import Home from "../pages/Home";

import Movies from "../features/movies/pages/Movies";
import MovieDetails from "../features/movies/pages/TheatresMovieShow";

import Theatres from "../features/theatres/pages/Theatres";
import TheatreDetails from "../features/theatres/pages/TheatresDetails";
import TheatresMovieShow from "../features/theatres/pages/TheatresMovieShow";


import Seats from "../features/seats/pages/Seats";

import AcceptManagerInvitation from "../features/manager/pages/managerSignup/AcceptManagerInvitation";
import BookingSummary from "../features/bookings/pages/bookingSummary";
import BookingSuccess from "../features/bookings/pages/BookingSuccess";


const PublicRouter = {
      path: "/",
    element: <PublicRoleRoute />,

    children: [
        {
            index: true,
            element: <Home />,
        },

        {
            path: "movies",
            element: <Movies />,
        },

        {
            path: "movies/:movieId",
            element: <MovieDetails />,
        },
         {
             path: "/accept-manager-invitation",
             element: <AcceptManagerInvitation />,
            },

        // {
        //     path: "events",
        //     element: <Events />,
        // },

        // {
        //     path: "events/:eventId",
        //     element: <EventDetails />,
        // },

        {
            path: "theatres",
            element: <Theatres />,
        },

        {
            path: "theatres/:theatreId",
            element: <TheatreDetails />,
        },

       {
        path: "movies/:movieId/theatres",
      element: <TheatresMovieShow />,
         },



         {
            path:"/shows/:showId/seats",
            element:<Seats/>
         },
         { path:"/booking/summary",
            element:<BookingSummary/>

         }
        
    
    ],
};

export default PublicRouter;