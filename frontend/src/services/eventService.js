import api from './api';

export const eventService = {
  async getEvents(params = {}) {
    const { data } = await api.get('/events', { params });
    return data;
  },

  async getEventById(id) {
    const { data } = await api.get(`/events/${id}`);
    return data;
  },

  async createEvent(payload) {
    const { data } = await api.post('/events', payload);
    return data;
  },

  async updateEvent(id, payload) {
    const { data } = await api.put(`/events/${id}`, payload);
    return data;
  },

  async deleteEvent(id) {
    const { data } = await api.delete(`/events/${id}`);
    return data;
  },

  async getEventRegistrations(id) {
    const { data } = await api.get(`/events/${id}/registrations`);
    return data;
  },
};
