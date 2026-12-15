import api from './api';

export const registrationService = {
  async registerForEvent(eventId) {
    const { data } = await api.post(`/registrations/${eventId}/register`);
    return data;
  },

  async getMyRegistrations() {
    const { data } = await api.get('/registrations/my');
    return data;
  },

  async cancelRegistration(id) {
    const { data } = await api.patch(`/registrations/${id}/cancel`);
    return data;
  },

  async getAllRegistrations() {
    const { data } = await api.get('/registrations');
    return data;
  },
};
