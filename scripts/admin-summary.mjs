const DAY = 86400000;
const formatters = new Map();

export function dayKey(time, timeZone = 'Europe/Moscow') {
  if (!formatters.has(timeZone)) formatters.set(timeZone, new Intl.DateTimeFormat('en-CA', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}));
  const parts = Object.fromEntries(formatters.get(timeZone).formatToParts(time).map(p => [p.type,p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function shiftDay(key, offset) {
  return new Date(Date.parse(key+'T12:00:00Z') + offset*DAY).toISOString().slice(0,10);
}

// Calendar dates use the restaurant's timezone, not the visitor's computer.
export function summarize(orders, reviews, {days = 7, now = Date.now(), timeZone = 'Europe/Moscow'} = {}) {
  if (![1,7,30].includes(days)) throw new Error('Unsupported summary period');
  const end = dayKey(now,timeZone), start = shiftDay(end,1-days);
  const within = row => Number.isFinite(row.created) && row.created <= now && dayKey(row.created,timeZone) >= start && dayKey(row.created,timeZone) <= end;
  const selected = orders.filter(within), completed = selected.filter(o => o.status === 'done');
  const feedback = reviews.filter(within);
  const revenue = completed.reduce((sum,o) => sum + o.total,0);
  const buckets = Array.from({length:days},(_,i) => ({date:shiftDay(start,i),revenue:0,count:0}));
  const byDate = new Map(buckets.map(b => [b.date,b]));
  const dishes = new Map();
  for (const order of completed) {
    const bucket = byDate.get(dayKey(order.created,timeZone));
    bucket.revenue += order.total; bucket.count++;
    for (const item of order.items) {
      const key = item.id || item.name;
      const dish = dishes.get(key) || {name:item.name,count:0};
      dish.count += item.qty; dishes.set(key,dish);
    }
  }
  return {days,start,end,total:selected.length,completed:completed.length,revenue,
    average:completed.length ? Math.round(revenue/completed.length) : 0,
    active:selected.filter(o => !['done','cancel'].includes(o.status)).length,
    cancelled:selected.filter(o => o.status === 'cancel').length,
    cash:completed.filter(o => o.pay === 'cash').reduce((sum,o) => sum+o.total,0),
    transfer:completed.filter(o => o.pay === 'transfer').reduce((sum,o) => sum+o.total,0),
    reviewCount:feedback.length,unanswered:feedback.filter(r => !r.reply?.trim()).length,
    rating:feedback.length ? feedback.reduce((sum,r) => sum+r.rating,0)/feedback.length : null,
    buckets,popular:[...dishes.values()].sort((a,b) => b.count-a.count || a.name.localeCompare(b.name,'ru')).slice(0,5)};
}
