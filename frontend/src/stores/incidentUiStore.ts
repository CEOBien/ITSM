import { create } from 'zustand';
import type { IncidentFilters } from '@/types/incident';

/**
 * incidentUiStore — chi luu UI state, KHONG luu server data
 * Server data duoc quan ly boi React Query
 */
interface IncidentUIState {
  selectedIds: Set<string>;
  isFilterOpen: boolean;
  activeTab: 'open' | 'resolved' | 'closed' | 'all';
  filters: IncidentFilters;

  toggleSelect: (id: string) => void;
  clearSelection: () => void;
  toggleFilter: () => void;
  setActiveTab: (tab: IncidentUIState['activeTab']) => void;
  setFilters: (filters: Partial<IncidentFilters>) => void;
  resetFilters: () => void;
}

const defaultFilters: IncidentFilters = { page: 1, pageSize: 20 };

export const useIncidentUIStore = create<IncidentUIState>((set) => ({
  selectedIds: new Set(),
  isFilterOpen: false,
  activeTab: 'open',
  filters: defaultFilters,

  toggleSelect: (id) =>
    set((s) => {
      const next = new Set(s.selectedIds);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return { selectedIds: next };
    }),

  clearSelection: () => set({ selectedIds: new Set() }),
  toggleFilter: () => set((s) => ({ isFilterOpen: !s.isFilterOpen })),
  setActiveTab: (tab) => set({ activeTab: tab }),

  setFilters: (partial) =>
    set((s) => ({ filters: { ...s.filters, ...partial, page: 1 } })),

  resetFilters: () => set({ filters: defaultFilters }),
}));
