import apiClient from '../../../service/apiClient';

const profileApi = {
  getProfileInfo: async () => {
    const response = await apiClient.get('/profile');
    return response.data;
  },

  updateprofile: async (data) => {

    const response = await apiClient.patch('/profile', data);

    return response.data;
  },

  logout: async () => {
  
    const response = await apiClient.post('/logout');
        localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
    return response.data;
  },

  logoutAll: async () => {
  
    const response = await apiClient.post('/logout-all');
        localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
    return response.data;
  },
};

export default profileApi;