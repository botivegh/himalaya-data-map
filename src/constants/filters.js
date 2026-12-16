export const FILTERS = [
  { id: 'all', label: 'All', test: () => true },
  { id: '8000', label: '8,000 m+', test: (peak) => peak.height >= 8000 },
  { id: '7000', label: '7,000 m+', test: (peak) => peak.height >= 7000 },
  { id: '6000', label: '6,000 m+', test: (peak) => peak.height >= 6000 },
  { id: 'unclimbed', label: 'Unclimbed', test: (peak) => !peak.firstAscent },
]
