// src/features/booking/hooks/useRazorpay.js
import { useCallback } from "react";

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

let scriptPromise = null;

// loads checkout.js once for the whole app
const loadScript = () => {

    if (window.Razorpay) return Promise.resolve(true);

    if (scriptPromise) return scriptPromise;

    scriptPromise = new Promise((resolve) => {

        const script = document.createElement("script");

        script.src = SCRIPT_SRC;
        script.onload = () => resolve(true);
        script.onerror = () => {
            scriptPromise = null;      // allow a retry
            resolve(false);
        };

        document.body.appendChild(script);
    });

    return scriptPromise;
};


const useRazorpay = () => {

    // options: the Razorpay checkout options
    // onFailed: called when the payment fails inside the checkout window
    const openCheckout = useCallback(async ({ options, onFailed }) => {

        const loaded = await loadScript();

        if (!loaded || !window.Razorpay) {
            throw new Error(
                "Could not load the payment window. Check your internet connection and try again."
            );
        }

        const checkout = new window.Razorpay(options);

        if (onFailed) {
            checkout.on("payment.failed", onFailed);
        }

        checkout.open();

        return checkout;

    }, []);

    return { openCheckout };
};

export default useRazorpay;