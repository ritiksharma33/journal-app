import { create } from 'zustand';
import api from '../../../lib/api';

const usePageStore = create((set, get) => ({
  pages: [],
  currentPage: null,
  isLoading: false,
  error: null,

  fetchPages: async (journalId, params = {}) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/journals/${journalId}/pages`, { params });
      const pagesData = res.data.pages || res.data || [];
      set({ pages: pagesData, isLoading: false });
      return pagesData;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to fetch pages',
        isLoading: false,
        pages: []
      });
      return [];
    }
  },

  getPage: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/pages/${id}`);
      set({ currentPage: res.data, isLoading: false });
      return res.data;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to fetch page',
        isLoading: false
      });
      return null;
    }
  },

  createPage: async (journalId, data = {}) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.post(`/journals/${journalId}/pages`, data);
      const newPage = res.data;
      set((state) => ({
        pages: [...state.pages, newPage],
        currentPage: newPage,
        isLoading: false
      }));
      return newPage;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to create page',
        isLoading: false
      });
      return null;
    }
  },

  // ✅ FIXED: correct endpoint
updatePageContent: async (id, content) => {
  try {
    const res = await api.put(`/pages/${id}/content`, content); // ✅ Fixed
    const updated = res.data;
    set((state) => ({
      pages: state.pages.map(p => p.id === id ? updated : p),
      currentPage: state.currentPage?.id === id ? updated : state.currentPage,
      isLoading: false
    }));
    return updated;
  } catch (error) {
    console.error('Update error:', error);
    set({ error: error.response?.data?.error || 'Failed to update page' });
    return null;
  }
},

  updatePageState: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.patch(`/pages/${id}/metadata`, data);
      const updated = res.data;
      set((state) => ({
        pages: state.pages.map(p => p.id === id ? updated : p),
        currentPage: state.currentPage?.id === id ? updated : state.currentPage,
        isLoading: false
      }));
      return updated;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to update page state',
        isLoading: false
      });
      return null;
    }
  },

  deletePage: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/pages/${id}`);
      set((state) => ({
        pages: state.pages.filter(p => p.id !== id),
        currentPage: state.currentPage?.id === id ? null : state.currentPage,
        isLoading: false
      }));
      return true;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to delete page',
        isLoading: false
      });
      return false;
    }
  },

  navigatePage: async (journalId, currentPageNumber, direction) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(
        `/journals/${journalId}/pages/navigation/${currentPageNumber}/${direction}`
      );
      const page = res.data;
      set({ currentPage: page, isLoading: false });
      return page;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'No adjacent page found',
        isLoading: false
      });
      return null;
    }
  },

  getPagesByDate: async (journalId, date) => {
    set({ isLoading: true, error: null });
    try {
      const res = await api.get(`/journals/${journalId}/pages/date/${date}`);
      set({ pages: res.data, isLoading: false });
      return res.data;
    } catch (error) {
      set({
        error: error.response?.data?.error || 'Failed to fetch pages by date',
        isLoading: false
      });
      return [];
    }
  },
}));

export default usePageStore;