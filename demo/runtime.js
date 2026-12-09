// Standalone presentation adapter: no production database or restaurant API.
(() => {
  const networkFetch=window.fetch.bind(window),key='buhgerz_hosted_demo_v1';
  window.BUHGERZ_HOSTED_DEMO=true;
  let state,pub,module;
  const ready=Promise.all([networkFetch('/buhgerz-demo/demo/public.json').then(r=>{if(!r.ok)throw new Error('Демо-меню недоступно');return r.json();}),import('/buhgerz-demo/scripts/admin-demo.mjs')]).then(([p,m])=>{
    pub=p;module=m;
    try{const saved=JSON.parse(localStorage.getItem(key)||'null');if(saved?.day===new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Moscow'})&&saved.data?.demo&&Array.isArray(saved.data.orders))state=saved.data;}catch{}
    if(!state)state=m.createDemo(pub);
    // Keep demo changes from earlier publications while upgrading their image URLs.
    state=JSON.parse(JSON.stringify(state,(field,value)=>['img','photo'].includes(field)&&typeof value==='string'&&/^\/?assets\/(bbq|cairo|carne-royal|desperado|el-loco|reviews\/demo-takeaway|reviews\/demo-dinner)\.png$/.test(value)?value.replace(/\.png$/,'.webp'):value));
    return state;
  });
  function persist(){try{localStorage.setItem(key,JSON.stringify({day:new Date().toLocaleDateString('en-CA',{timeZone:'Europe/Moscow'}),data:state}));}catch{throw new Error('Браузер не смог сохранить демо. Освободите место или разрешите локальное хранилище.');}}
  function quote(input){
    if(input.coupon)throw new Error('Промокоды в презентации не настроены');
    if(!Array.isArray(input.items)||!input.items.length)throw new Error('Корзина пуста');
    const items=input.items.map(line=>{
      const item=pub.catalog.find(x=>x.id===line.id&&x.active);
      if(!item||!Number.isInteger(line.qty)||line.qty<1||line.qty>30)throw new Error('Проверьте состав заказа');
      const removed=line.removed||[],added=(line.added||[]).map(id=>pub.addons.find(a=>a.id===id&&item.addonIds.includes(id)));
      if(removed.some(x=>!item.ing.includes(x))||added.some(x=>!x))throw new Error('Проверьте добавки');
      return {id:item.id,name:item.name,img:item.img,qty:line.qty,unit:item.price+added.reduce((n,a)=>n+a.price,0),removed,added,category:item.category};
    });
    const subtotal=items.reduce((sum,x)=>sum+x.unit*x.qty,0);
    const zone=pub.delivery.zones.find(x=>x.id===input.zoneId);
    if(input.mode==='delivery'&&!zone)throw new Error('Выберите зону доставки');
    if(input.mode==='delivery'&&subtotal<zone.minimum)throw new Error('Минимальная сумма заказа: '+zone.minimum+' ₽');
    const delivery=input.mode==='delivery'&&!(zone.freeFrom>0&&subtotal>=zone.freeFrom)?zone.price:0;
    return {items,subtotal,delivery,discount:0,spent:0,gifts:[],total:subtotal+delivery};
  }
  window.BUHGERZ_DEMO={
    async data(){await ready;return state;},
    async mutate(route,input){await ready;const result=module.mutateDemo(state,route,input);persist();return result;},
    async reset(){await ready;state=module.createDemo(pub);persist();return state;}
  };
  window.fetch=async(input,options={})=>{
    const url=new URL(typeof input==='string'?input:input.url,location.href);
    if(url.origin!==location.origin||!url.pathname.startsWith('/buhgerz-demo/api/'))return networkFetch(input,options);
    const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
    try{
      await ready;const route=url.pathname.slice(18),body=options.body?JSON.parse(options.body):{};
      if(route==='public')return json(pub);
      if(route==='health')return json({ok:true,storage:'browser-demo'});
      if(route==='guest/session')return json({authenticated:false,smsEnabled:false});
      if(route==='session')return json({authenticated:false,setup:false});
      if(route==='orders/quote')return json(quote(body));
      if(route==='orders'){
        const existing=state.orders.find(o=>o.requestKey===body.requestKey);if(existing)return json({order:existing,whatsapp:'/buhgerz-demo/admin/?tab=orders'});
        const priced=quote(body);if(priced.total!==body.expectedTotal)return json({error:'Сумма изменилась. Повторите оформление'},409);
        const now=Date.now(),order={...priced,id:Math.max(...state.orders.map(o=>o.id))+1,name:String(body.name||'Демо-гость'),phone:String(body.phone||'').replace(/\D/g,''),mode:body.mode,pay:body.pay,address:body.address||'',comment:body.comment||'',created:now,updated:now,status:'new',version:1,requestKey:body.requestKey,receipt:body.receipt};
        state.orders.unshift(order);
        let guest=state.guests.find(g=>g.phone===order.phone);if(!guest){guest={phone:order.phone,name:order.name,notes:'Демонстрационный заказ',count:0,spent:0,points:0,xp:0,level:'Новичок',created:now,blocked:0};state.guests.unshift(guest);}guest.count++;
        persist();return json({order,whatsapp:'/buhgerz-demo/admin/?tab=orders'});
      }
      if(route==='orders/receipt'){
        const order=state.orders.find(o=>o.id===body.id&&o.receipt&&o.receipt===body.receipt);
        return order?json({...order,review:state.reviews.find(r=>r.orderId===order.id)||null}):json({error:'Демо-заказ не найден'},404);
      }
      if(route==='reviews')return json({error:'В презентации показаны готовые отзывы. Отправка новых отзывов будет доступна в рабочей версии.'},400);
      return json({error:'В этой версии доступна демонстрация. Рабочий вход и SMS не подключены.'},400);
    }catch(error){return json({error:error.message},400);}
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const bar=document.createElement('div');bar.className='hosted-demo-bar';bar.innerHTML='<span><b>Демо BUHGERZ</b> · данные только в этом браузере</span><a href="/buhgerz-demo/">Сайт</a><a href="/buhgerz-demo/admin/">Админка</a>';
    document.body.appendChild(bar);
  });
})();
