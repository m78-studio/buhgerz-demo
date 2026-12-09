import {dayKey,shiftDay} from './admin-summary.mjs';

// These fixtures only exist in the preview tab. They never reach the orders/reviews API.
const names = ['Ислам','Марьям','Адам','Муса','Амина','Хамзат','Зарема','Рамзан','Малика','Усман','Хеда','Ахмед','Патимат','Саид','Луиза','Ибрагим','Мадина','Ясмина','Мансур','Седа','Хасан','Айша','Тимур','Лейла'];
const feedback = [
  [5,'Брали бургеры всей семьёй. Всё горячее, котлеты сочные. Отдельное спасибо, что учли просьбу убрать лук!','Спасибо! Рады, что всей семье понравилось. Ждём вас снова.'],
  [4,'Вкусно, но доставку ждали чуть дольше обещанного. Бургеры приехали тёплыми.',''],
  [5,'Заказ на самовывоз уже был готов к моему приходу. Очень удобно.','Спасибо за отзыв! Приятно, что всё получилось быстро.'],
  [3,'Бургер понравился, а картофель приехал уже остывшим. Хотелось бы погорячее.','Спасибо, что рассказали. Проверим упаковку и передачу заказов курьеру.'],
  [5,'Заказываю второй раз. Состав совпадает с заказом, ничего не забыли.',''],
  [5,'Хорошая порция, аккуратно упаковано. Будем заказывать ещё.','Будем рады новым заказам! Спасибо за доверие.'],
  [4,'Всё понравилось. Соуса хотелось чуть больше, в следующий раз добавлю отдельно.','Спасибо! К бургеру можно выбрать дополнительный соус при заказе.'],
  [5,'Первый заказ — и сразу удачный. Спасибо за вкусный ужин.',''],
  [5,'Сделали всё по пожеланиям, без лишних ингредиентов. Отлично!','Рады, что смогли угодить. Спасибо за отзыв!'],
  [4,'Привезли аккуратно. По вкусу всё хорошо, хотелось бы побольше салфеток.','Учтём пожелание по салфеткам. Спасибо за обратную связь.'],
  [5,'Заказали обед в офис. Каждый нашёл свой бургер, упаковки подписаны.',''],
  [5,'Очень понравилось, как приготовили мясо. Приедем снова.','Спасибо! Будем ждать в гостях.'],
  [3,'В час пик пришлось подождать. Еда вкусная, но время ожидания лучше уточнять заранее.','Спасибо за замечание. Будем точнее сообщать время приготовления.'],
  [5,'Большой заказ собрали полностью, всё на месте. Спасибо команде.',''],
  [4,'Удобно выбрать состав на сайте. Получилось забрать без очереди, пока всё горячее.','Спасибо! Рады, что самовывоз оказался удобным.'],
  [5,'Приятно, что перезвонили и уточнили пожелания к заказу.','Спасибо за добрые слова!'],
  [5,'Хороший ужин после рабочего дня. Всё свежее и сытное.',''],
  [4,'Понравились бургеры и напитки. В следующий раз попробуем другие позиции.','Будем рады видеть вас снова!']
];

function localTime(date,hour,timeZone) {
  const target = Date.parse(date+'T00:00:00Z') + hour*3600000;
  let result = target;
  const fmt = new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  for(let i=0;i<3;i++) {
    const p = Object.fromEntries(fmt.formatToParts(result).map(x=>[x.type,x.value]));
    const wall = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
    result += target-wall;
  }
  return result;
}

export function createDemo(pub,now = Date.now()) {
  const config = {};
  for(const key of ['catalog','addons','settings','delivery','hours','loyalty','promos','content']) config[key] = {value:structuredClone(pub[key]),version:1};
  config.templates = {value:[{label:'Благодарность',text:'Спасибо за отзыв! Рады, что вам понравилось. Ждём вас снова!'},{label:'Замечание по заказу',text:'Спасибо за обратную связь. Проверим, что произошло, и свяжемся с вами.'}],version:1};
  const timeZone = pub.settings.timezone, today = dayKey(now,timeZone), midnight = localTime(today,0,timeZone);
  const guests = names.map((name,i) => ({name,phone:'7000000'+String(i+1).padStart(4,'0'),notes:'Демонстрационный гость',created:now,count:0,spent:0,points:0,xp:0,level:pub.loyalty.levels[0].name,blocked:0}));
  const catalog = pub.catalog.filter(x => x.active !== false);
  const fallback = catalog[0] || {id:'demo-burger',name:'Демо-бургер',price:400,ing:[],addonIds:[]};
  const line = (id,qty=1,custom=false) => {
    const item = catalog.find(x=>x.id===id) || fallback;
    const addon = custom && pub.addons.find(x=>x.id==='addon-1' && x.active !== false && item.addonIds?.includes(x.id));
    return {id:item.id,name:item.name,qty,unit:item.price+(addon ? addon.price : 0),removed:custom && item.ing?.includes('Красный лук') ? ['Красный лук'] : [],added:addon ? [{id:addon.id,name:addon.name,price:addon.price}] : []};
  };
  const baskets = [()=>[line('bbq',2,true),line('fries')],()=>[line('box-royal'),line('cola')],()=>[line('box-bbq')],()=>[line('carne')],()=>[line('desperado',2),line('mors',2)],()=>[line('el-loco'),line('wedges'),line('fanta')],()=>[line('cairo'),line('rings'),line('cola')],()=>[line('box-bbq',2),line('nuggets')]];
  function order(id,guestIndex,created,status,index) {
    const guest = guests[guestIndex%guests.length], items = baskets[index%baskets.length]();
    const subtotal = items.reduce((s,x)=>s+x.unit*x.qty,0), discount = index%11===7 ? Math.round(subtotal*.1) : 0;
    const mode = index%3===1 || status==='transit' ? 'delivery' : 'pickup';
    return {id,phone:guest.phone,name:guest.name,created,updated:Math.min(now,created+25*60000),status,version:1,
      mode,pay:index%3===1?'transfer':'cash',address:mode==='delivery'?'Демо-адрес, дом 12, квартира 4':'',items,subtotal,discount,
      total:subtotal-discount,delivery:0,spent:0,gifts:[],comment:index%8===0?'Пожалуйста, положите салфетки.':'',
      ...(status==='cancel'?{cancelReason:'Гость изменил планы до начала приготовления'}:{})};
  }
  const orders = ['new','cooking','ready','transit'].map((status,i)=>order(1042-i,i,Math.max(midnight,now-(i+1)*5*60000),status,i));
  let id = 1038;
  for(let day=0;day<30;day++) {
    const count = 8+(day*7)%5, date = shiftDay(today,-day);
    for(let i=0;i<count;i++) {
      const fraction = (count-i)/(count+1);
      const created = day===0 ? midnight+Math.floor(Math.max(0,now-midnight-30*60000)*fraction) : localTime(date,10+11*fraction,timeZone);
      orders.push(order(id--,day*3+i,created,day%4===0 && i===count-1?'cancel':'done',day*count+i));
    }
  }
  const done = orders.filter(o=>o.status==='done');
  const reviewDays = [0,0,0,1,2,3,4,5,6,7,9,11,14,17,20,23,26,29];
  const used = new Set();
  const reviews = feedback.map(([rating,text,reply],i) => {
    const match = done.find(o=>dayKey(o.created,timeZone)===shiftDay(today,-reviewDays[i]) && !used.has(o.id)) || done.find(o=>!used.has(o.id));
    used.add(match.id);
    return {id:200-i,orderId:match.id,phone:match.phone,name:match.name,rating,text,reply,photo:'',visible:reply?1:0,pinned:i===0?1:0,created:Math.min(now,match.updated+30*60000)};
  }).sort((a,b)=>b.created-a.created);
  // Shared presentation attachments and discussion examples for the admin and storefront.
  const extras = {
    200:{photo:'assets/reviews/demo-takeaway.webp',discussion:[{name:'Амина',role:'Гость',text:'Тоже беру без лука. Удобно, что состав можно выбрать при заказе.'},{name:'BUHGERZ',role:'Владелец',text:'Да, ингредиенты можно убрать прямо в карточке бургера.',owner:true}]},
    198:{photo:'assets/reviews/demo-dinner.webp',discussion:[{name:'Муса',role:'Гость',text:'А сколько времени ждали самовывоз?'},{name:'Адам',role:'Автор отзыва',text:'Мой заказ был готов примерно через 15 минут.'}]},
    197:{discussion:[{name:'Зарема',role:'Гость',text:'Мне нравится, что замечания здесь тоже получают ответ.'}]}
  };
  reviews.forEach(review=>Object.assign(review,extras[review.id]||{},{demo:true}));
  for(const guest of guests) {
    const own = orders.filter(o=>o.phone===guest.phone);
    guest.created = Math.min(...own.map(o=>o.created));
    guest.count = own.length;
    guest.spent = own.filter(o=>o.status==='done').reduce((sum,o)=>sum+o.total,0);
  }
  return {config,orders,guests,reviews,coupons:[],opening:{open:true},login:'Демо-администратор',demo:true};
}

export function mutateDemo(data,route,input,now=Date.now()) {
  if(route==='admin/order') {
    const order = data.orders.find(o=>o.id===input.id);
    if(!order) throw new Error('Заказ не найден');
    if(order.version!==input.version) throw new Error('Заказ уже изменён. Откройте его снова');
    const next = {new:['cooking','done','cancel'],cooking:['ready','done','cancel'],ready:order.mode==='delivery'?['transit','done','cancel']:['done','cancel'],transit:['done','cancel'],done:['cancel'],cancel:[]};
    if(!next[order.status].includes(input.status)) throw new Error('Этот переход недоступен');
    if(input.status==='cancel' && !input.reason?.trim()) throw new Error('Укажите причину отмены');
    Object.assign(order,{status:input.status,updated:now,version:order.version+1});
    if(input.status==='cancel') {
      order.cancelReason=input.reason.trim();
      data.reviews.filter(r=>r.orderId===order.id).forEach(r=>r.visible=0);
    }
    const guest=data.guests.find(g=>g.phone===order.phone);
    guest.spent=data.orders.filter(o=>o.phone===guest.phone && o.status==='done').reduce((sum,o)=>sum+o.total,0);
  } else if(route==='admin/review') {
    const review=data.reviews.find(r=>r.id===input.id);
    if(!review) throw new Error('Отзыв не найден');
    if(input.visible && data.orders.find(o=>o.id===review.orderId).status==='cancel') throw new Error('Нельзя публиковать отзыв отменённого заказа');
    Object.assign(review,{reply:input.reply.trim(),visible:input.visible?1:0,pinned:input.pinned?1:0});
  } else {
    throw new Error('В демо можно менять статусы заказов и отвечать на отзывы. Остальные настройки доступны в рабочей админке.');
  }
  return {ok:true};
}
