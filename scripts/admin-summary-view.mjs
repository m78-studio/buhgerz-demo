const esc = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = value => Number(value).toLocaleString('ru-RU')+' ₽';
const date = (key,month='short') => new Date(key+'T12:00:00Z').toLocaleDateString('ru-RU',{timeZone:'UTC',day:'numeric',month});

export function summaryView(s) {
  const max = Math.max(1,...s.buckets.map(b=>b.revenue));
  const label = s.days===1 ? date(s.end,'long') : date(s.start)+' — '+date(s.end,'long');
  return `<div class="period-switch" role="group" aria-label="Период сводки">${[[1,'Сегодня'],[7,'7 дней'],[30,'30 дней']].map(([days,text])=>`<button data-period="${days}" aria-pressed="${s.days===days}" class="${s.days===days?'active':''}">${text}</button>`).join('')}</div>
    <p class="period-caption">${label}${s.days>1?' · включая сегодня':''}</p>
    <div class="stat-grid summary-stats" aria-live="polite">
      <div class="stat"><small>Сумма выполненных</small><strong data-stat="revenue">${money(s.revenue)}</strong></div>
      <div class="stat"><small>Средний чек</small><strong data-stat="average">${money(s.average)}</strong></div>
      <div class="stat"><small>Выполнено заказов</small><strong data-stat="completed">${s.completed}</strong></div>
      <div class="stat"><small>Всего заказов</small><strong data-stat="total">${s.total}</strong></div>
    </div>
    <div class="body-pad summary-body"><div class="summary-status"><span><i class="status-dot"></i> В работе <b>${s.active}</b></span><span>Отменено <b>${s.cancelled}</b></span></div>
    <h3>${s.days===1?'За сегодня':'Сумма по дням'}</h3>
    ${s.days===1?`<div class="today-revenue"><span class="today-line" style="width:${s.revenue?100:0}%"></span></div><div class="between"><small>${date(s.end)}</small><strong>${money(s.revenue)}</strong></div>`:`<div class="revenue-chart ${s.days===30?'month-chart':''}" role="img" aria-label="Суммы выполненных заказов за ${s.days} дней. Числа доступны в таблице ниже.">${s.buckets.map((b,i)=>`<div class="revenue-day"><span title="${date(b.date)}: ${money(b.revenue)}, заказов: ${b.count}" class="revenue-bar" style="height:${b.revenue?Math.max(3,b.revenue/max*112):0}px"></span><small>${s.days===7||i%5===0||i===s.buckets.length-1?Number(b.date.slice(-2)):''}</small></div>`).join('')}</div>`}
    <p class="summary-note">Заказы по дате оформления. В сумму входят только выполненные заказы; факт оплаты проверяется отдельно.</p>
    ${s.days>1?`<details class="summary-details"><summary>Суммы по дням</summary><table class="tiny-table"><thead><tr><th scope="col">Дата</th><th scope="col">Выполнено</th><th scope="col">Сумма</th></tr></thead><tbody>${s.buckets.slice().reverse().map(b=>`<tr><td>${date(b.date)}</td><td>${b.count}</td><td>${money(b.revenue)}</td></tr>`).join('')}</tbody></table></details>`:''}
    <h3 class="subheading">Способ оплаты</h3><div class="summary-line"><span>Наличные</span><strong>${money(s.cash)}</strong></div><div class="summary-line"><span>Перевод</span><strong>${money(s.transfer)}</strong></div>
    <h3 class="subheading">Отзывы за период</h3><div class="feedback-stats"><div><strong>${s.rating===null?'—':s.rating.toFixed(1).replace('.',',')}</strong><small>средняя оценка / 5</small></div><div><strong>${s.reviewCount}</strong><small>отзывов</small></div><div><strong>${s.unanswered}</strong><small>без ответа</small></div></div>
    <h3 class="subheading">Популярные блюда</h3><p class="summary-note">Количество позиций в выполненных заказах за выбранный период.</p>${s.popular.map((dish,i)=>`<div class="popular-row"><span class="popular-rank">${i+1}</span><span class="grow">${esc(dish.name)}</span><strong>${dish.count} <small>шт.</small></strong></div>`).join('')||'<p class="muted">Появятся после первых выполненных заказов.</p>'}</div>`;
}
