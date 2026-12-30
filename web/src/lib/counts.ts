const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** "3 records · 1 thing · 2 measurements", "2 things", or "Nothing yet" for a space card. */
export function countLabel(records: number, things: number, measurements = 0) {
  const parts = [
    records > 0 ? plural(records, 'record') : '',
    things > 0 ? plural(things, 'thing') : '',
    measurements > 0 ? plural(measurements, 'measurement') : '',
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' · ') : 'Nothing yet'
}
