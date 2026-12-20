import { RouterProvider } from "react-router-dom";
import router from "./router";
import NetworkError from "../pages/errorPage/NetworkError";

const App = () => {
    <NetworkError />
    return <RouterProvider router={router} />;
};

export default App;