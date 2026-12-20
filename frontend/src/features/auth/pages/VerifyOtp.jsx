

import VerifyOtpForm from "../components/verifyOtpForm";
import ResendOtp from "../components/ResendOtp";



const VerifyOtp = () => {

    const email =
        sessionStorage.getItem("verificationEmail");

    return (
        <div>

            <h1>Verify OTP</h1>

            <p>
                OTP sent to:
            </p>

            <strong>
                {email}
            </strong>

            <VerifyOtpForm />

            <ResendOtp
                email={email}
            />

        </div>
    );
};

export default VerifyOtp;