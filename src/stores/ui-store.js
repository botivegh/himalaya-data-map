import { defineStore } from 'pinia'

export const useUiStore = defineStore('ui-store', {
  state: () => ({
    light: 'dawn',
    orbiting: false,
    aboutOpen: false,
    mapStatus: 'loading', // 'loading' | 'ready' | 'error'
    mapLng: null, // longitude at the centre of the view, marked on the skyline
  }),
})
