// src/features/auth/api/authApi.js

import apiClient from "../../../service/apiClient";

const authApi = {

    signup: async (data) => {
        const response = await apiClient.post(
            "/signup",
            data
        );

        return response.data;
    },

    resendOtp: async (data) => {
        const response = await apiClient.post(
            "/resend-otp",
            data
        );

        return response.data;
    },

    verifyOtp: async (data) => {
        const response = await apiClient.post(
            "/verify-otp",
            data
        );

        return response.data;
    },

    login: async (data) => {
        const response = await apiClient.post(
            "/login",
            data
                
        );

        return response.data;
    },
      logout: async () => {
    const response = await apiClient.post('/logout');
    return response.data;
  },

    refreshToken: async () => {
        const response = await apiClient.post(
            "/refresh"
        );

        return response.data;
    },
  

   

};

export default authApi;