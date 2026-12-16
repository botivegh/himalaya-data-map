const PATHS = {
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM20 20l-4.8-4.8',
  close: 'M5 5l14 14M19 5L5 19',
  play: 'M7 4.5v15l12-7.5Z',
  pause: 'M8 5v14M16 5v14',
  west: 'M19 12H5M11 6l-6 6 6 6',
  east: 'M5 12h14M13 6l6 6-6 6',
  orbit: 'M20 12a8 8 0 1 1-2.6-5.9M20 3v4.5h-4.5',
  overview: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  target: 'M12 3v4M12 17v4M3 12h4M17 12h4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4ZM12 16.5a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4Z',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v5.5M12 7.6v.1',
  dawn: 'M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 9V4M9.5 6.2 12 3.8l2.5 2.4',
  day: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  dusk: 'M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 4v5M9.5 6.8 12 9.2l2.5-2.4',
  night: 'M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z',
}

export default {
  name: 'AppIcon',
  props: { name: { type: String, required: true } },
  setup: () => ({ PATHS }),
  template: /* html */ `
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="PATHS[name]" /></svg>
  `,
}
