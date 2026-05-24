import { create } from "zustand";

export const useVasudevStore = create((set) => ({
  pulseData: [],
  selectedCountry: null,
  briefing: null,
  loadingBriefing: false,
  activeCategory: "all",
  mapStyle: "dark",
  globalPulse: null,
  timeMachineDate: null,

  setPulseData: (pulseData) => set({ pulseData }),
  selectCountry: (selectedCountry) => set({ selectedCountry, briefing: null }),
  setBriefing: (briefing) => set({ briefing, loadingBriefing: false }),
  setLoadingBriefing: (loadingBriefing) => set({ loadingBriefing }),
  setCategory: (activeCategory) => set({ activeCategory }),
  setMapStyle: (mapStyle) => set({ mapStyle }),
  setGlobalPulse: (globalPulse) => set({ globalPulse }),
  setTimeMachineDate: (timeMachineDate) => set({ timeMachineDate }),
  closeBriefing: () => set({ selectedCountry: null, briefing: null }),
}));
