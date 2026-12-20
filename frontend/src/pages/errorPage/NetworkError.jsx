
import { useEffect, useState } from "react";
import "./ErrorPages.css";
import { MdSignalWifiConnectedNoInternet0 } from "react-icons/md";

export default function NetworkError() {
    const [online, setOnline] = useState(navigator.onLine);

    useEffect(() => {
        const handleOnline = () => setOnline(true);
        const handleOffline = () => setOnline(false);

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, []);

    const retry = () => {
        window.location.reload();
    };

    return (
        <main className="error-page">
            <div className="error-card">
                <div className="error-icon network-icon">
                    <span><MdSignalWifiConnectedNoInternet0/></span>
                </div>

                <p className="error-code">CONNECTION ERROR</p>

                <h1>
                    {online
                        ? "Connection restored"
                        : "You're offline"}
                </h1>

                <p className="error-description">
                    {online
                        ? "Your internet connection is back. Try loading the page again."
                        : "We couldn't connect to the internet. Check your connection and try again."}
                </p>

                <button
                    className="error-primary-btn"
                    onClick={retry}
                    disabled={!online}
                >
                    Try Again
                </button>
            </div>
        </main>
    );
}
