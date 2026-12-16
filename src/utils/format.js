const number = new Intl.NumberFormat('en-GB')
const percent = new Intl.NumberFormat('en-GB', { style: 'percent', maximumFractionDigits: 1 })
const list = new Intl.ListFormat('en-GB', { type: 'conjunction' })

export const formatNumber = (value) => number.format(value)
export const formatMetres = (value) => `${number.format(value)} m`
export const formatShare = (part, whole) => (whole ? percent.format(part / whole) : 'n/a')
export const formatList = (items) => list.format(items)

export const plural = (count, one, many = `${one}s`) =>
  `${formatNumber(count)} ${count === 1 ? one : many}`

/** Lower case, without accents, so "cho oyu" also finds "Cho Oyu". */
export const normalise = (value) =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase()
