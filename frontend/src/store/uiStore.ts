"use client";
import { create } from "zustand";

interface UIState {
  sidebarCollapsed: boolean;
  copilotOpen: boolean;
  activeTicketId: string | null;
  setSidebarCollapsed: (v: boolean) => void;
  toggleSidebar: () => void;
  setCopilotOpen: (v: boolean) => void;
  setActiveTicketId: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  copilotOpen: true,
  activeTicketId: null,
  setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  setCopilotOpen: (v) => set({ copilotOpen: v }),
  setActiveTicketId: (id) => set({ activeTicketId: id }),
}));
