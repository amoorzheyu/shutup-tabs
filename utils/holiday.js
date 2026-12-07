export const sources = year => [
  `https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/${year}.json`,
  `https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/${year}.json`,
  `https://fastly.jsdelivr.net/gh/NateScarlet/holiday-cn@master/${year}.json`,
];

export function parseHoliday(data, year) {
  if (data.year !== year || !Array.isArray(data.days) || !data.days.length) throw Error('Invalid holiday data');
  const days = {};
  for (const d of data.days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || new Date(`${d.date}T00:00:00Z`).toISOString().slice(0, 10) !== d.date || typeof d.isOffDay !== 'boolean') throw Error('Invalid day');
    days[d.date] = !d.isOffDay;
  }
  return days;
}

export async function holidays(cache, years) {
  const result = {...cache, attempts: {...cache.attempts}};
  await Promise.all(years.map(async year => {
    const now = Date.now();
    if (now - Date.parse(cache[year]?.updatedAt) < 86400000 || now - (result.attempts[year] || 0) < 86400000) return;
    result.attempts[year] = now;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const days = await Promise.any(sources(year).map(async url => {
        const response = await fetch(url, {signal: controller.signal, cache: 'no-cache'});
        if (!response.ok) throw Error(response.status);
        return parseHoliday(await response.json(), year);
      }));
      result[year] = {updatedAt: new Date().toISOString(), days};
    } catch {
      // Preserve existing data and wait 24 hours before another attempt.
    } finally {
      clearTimeout(timeout);
      controller.abort();
    }
  }));
  return result;
}
