import { create } from 'zustand';
import api from '../../../lib/api';

const useJournalStore = create((set, get) => ({
  journals: [],
  currentJournal: null,
  isLoading: false,
  error: null,

  fetchJournals: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get('/journals');
      // ✅ Handle both array and object responses
      const journalsData = Array.isArray(res.data) ? res.data : res.data.journals || [];
      set({ journals: journalsData, isLoading: false });
      return journalsData;
    } catch (error) {
      set({ 
        error: error.response?.data?.error || 'Failed to fetch journals', 
        isLoading: false,
        journals: [] // ✅ Reset to empty array on error
      });
      return [];
    }
  },
  createJournal: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post('/journals', data);
      const newJournal = res.data;
      set((state) => ({ 
        journals: [newJournal, ...state.journals], 
        isLoading: false 
      }));
      return newJournal;
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to create journal', isLoading: false });
      return null;
    }
  },

  getJournal: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/journals/${id}`);
      set({ currentJournal: res.data, isLoading: false });
      return res.data;
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to fetch journal', isLoading: false });
      return null;
    }
  },

  updateJournal: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.put(`/journals/${id}`, data);
      const updated = res.data;
      set((state) => ({
        journals: state.journals.map(j => j.id === id ? updated : j),
        currentJournal: state.currentJournal?.id === id ? updated : state.currentJournal,
        isLoading: false
      }));
      return updated;
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to update journal', isLoading: false });
      return null;
    }
  },

  deleteJournal: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/journals/${id}`);
      set((state) => ({
        journals: state.journals.filter(j => j.id !== id),
        currentJournal: state.currentJournal?.id === id ? null : state.currentJournal,
        isLoading: false
      }));
      return true;
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to delete journal', isLoading: false });
      return false;
    }
  },

  archiveJournal: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.put(`/journals/${id}/archive`);
      const updated = res.data;
      set((state) => ({
        journals: state.journals.map(j => j.id === id ? updated : j),
        currentJournal: state.currentJournal?.id === id ? updated : state.currentJournal,
        isLoading: false
      }));
      return updated;
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to archive journal', isLoading: false });
      return null;
    }
  },

  generateIndex: async (journalId) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post(`/index/journals/${journalId}/generate`);
      set({ isLoading: false });
      return res.data.entries;
    } catch (error) {
      set({ error: error.response?.data?.error || 'Failed to generate index', isLoading: false });
      return null;
    }
  },
}));

export default useJournalStore;