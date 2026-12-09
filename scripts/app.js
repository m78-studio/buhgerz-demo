let PUB=window.BUHGERZ_PUBLIC;
let PHONE,BURGERS,OTHER,ADDONS,REVIEWS,REVIEW_VIEW,FAQS,DOCS;
const R=p=>typeof p==='string'&&/^assets\/(bbq|cairo|carne-royal|desperado|el-loco)\.png$/.test(p)?p.replace(/\.png$/,'.webp'):p;
const fmt=n=>Number(n||0).toLocaleString('ru-RU')+' ₽';
const plural=n=>{const a=n%10,b=n%100;return a===1&&b!==11?'блюдо':a>=2&&a<=4&&(b<12||b>14)?'блюда':'блюд';};
const TABS=[['burgers','Бургеры'],['combo','Комбо'],['snacks','Закуски'],['drinks','Напитки']];
const INSTA=[1,2,3,4,5].map(n=>({src:'assets/reels/'+n+'.mp4',poster:'assets/posters/'+n+'.webp'}));
const SOUND_ON='M8 4.2a2.5 2.5 0 0 1 0 3.6M9.3 3a4.2 4.2 0 0 1 0 6';
const SOUND_OFF='M8 4.5l2.5 3M10.5 4.5L8 7.5';
function syncPublic(p){PUB=p;PHONE=p.settings.whatsapp;const available=p.catalog.filter(x=>x.active&&x.components.every(c=>p.catalog.some(i=>i.id===c.id&&i.active)));BURGERS=available.filter(x=>x.category==='burgers');OTHER=Object.fromEntries(TABS.slice(1).map(([c])=>[c,available.filter(x=>x.category===c)]));ADDONS=p.addons.map(x=>[x.name,x.price,x.id]);REVIEW_VIEW=window.BUHGERZ_REVIEW_VIEW(p);REVIEWS=REVIEW_VIEW.reviews;FAQS=p.content.faqs;DOCS=p.content.docs;}
syncPublic(PUB);
const maskPhone = v => {
  let d = v.replace(/\D/g, ''); if (!d) return '';
  if (d[0] === '8') d = '7' + d.slice(1); if (d[0] !== '7') d = '7' + d; d = d.slice(0, 11);
  let o = '+7'; if (d.length > 1) o += ' (' + d.slice(1, 4); if (d.length > 4) o += ') ' + d.slice(4, 7);
  if (d.length > 7) o += '-' + d.slice(7, 9); if (d.length > 9) o += '-' + d.slice(9, 11); return o;
};

class Component extends DCLogic {
  state = { zoneId:PUB.delivery.zones[0]?.id||'',coupon:'',points:0,quote:null,quoteError:'',quoting:false,sending:false,orderId:'',tab: 'burgers', scrolled: false, pid: null, removed: [], adds: [], qty: 1, cart: [], cartOpen: false, mode:PUB.delivery.enabled?'delivery':'pickup', name: 'Демо-гость', phone: '+7 (000) 000-00-99', address: 'Демо-адрес, дом 12', comment: '', faq: 0, muted: true, toast: '', error: '', spin: {}, bump: 0, sound: null, pay:PUB.settings.cash?'cash':'transfer', consent: false, sent: false, lastLink: '', doc: null };
  videoRef = React.createRef();

  componentDidMount() {
    setTimeout(() => this.forceUpdate(), 50);
    if(['#reviews','#menu','#about','#delivery','#faq'].includes(location.hash))document.fonts.ready.then(()=>requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'})));
    this.publicTimer=setInterval(()=>this.refreshPublic(),30000);this.requestQuote();
    this.onScroll = () => { const s = window.scrollY > 40; if (s !== this.state.scrolled) this.setState({ scrolled: s }); };
    window.addEventListener('scroll', this.onScroll, { passive: true });
    this.onScroll();
    try { const c = JSON.parse(localStorage.getItem('buhgerz_cart') || '[]'); if (Array.isArray(c) && c.length) this.setState({ cart: c }); } catch (e) {}
    this.keepPlaying = () => this.applySound(this.state.sound);
    document.addEventListener('visibilitychange', this.keepPlaying);
    this.videoVisibility = new Map();
    this.videoObserver = new IntersectionObserver(entries => {
      for (const entry of entries) this.videoVisibility.set(entry.target, entry.isIntersecting);
      this.applySound(this.state.sound);
    }, { threshold: .15 });
    document.querySelectorAll('video[data-src]').forEach(el => this.videoObserver.observe(el));
    this.onKey = e => { if (e.key !== 'Escape') return; const s = this.state; if (s.doc) this.setState({ doc: null }); else if (s.pid) this.setState({ pid: null }); else if (s.cartOpen) this.setState({ cartOpen: false }); };
    window.addEventListener('keydown', this.onKey);
  }
  applySound(snd) {
    document.querySelectorAll('video[data-src]').forEach(el => {
      const id = el.dataset.reel ?? 'about';
      const visible = this.videoVisibility?.get(el) && !document.hidden;
      if (!visible) { el.pause(); return; }
      if (!el.getAttribute('src')) { el.src = el.dataset.src; el.load(); }
      el.loop = true; el.muted = String(snd) !== id;
      if (el.paused) el.play().catch(() => { el.muted = true; });
    });
  }
  setSound(id) { const snd = this.state.sound === id ? null : id; this.applySound(snd); this.setState({ sound: snd }); }
  componentDidUpdate(){document.body.style.overflow=(this.state.pid||this.state.cartOpen||this.state.doc)?'hidden':'';const signature=JSON.stringify(this.orderPayload());if(signature!==this.lastQuoteSignature){this.lastQuoteSignature=signature;this.setState({quote:null,quoting:this.state.cart.length>0});clearTimeout(this.quoteTimer);this.quoteTimer=setTimeout(()=>this.requestQuote(),220);}}

  componentWillUnmount() { clearInterval(this.publicTimer);clearTimeout(this.quoteTimer); window.removeEventListener('scroll', this.onScroll); clearTimeout(this.tt); clearTimeout(this.ot); this.videoObserver?.disconnect(); document.removeEventListener('visibilitychange', this.keepPlaying); window.removeEventListener('keydown', this.onKey); document.body.style.overflow = ''; }

  saveCart(cart) { this.setState({ cart }); try { localStorage.setItem('buhgerz_cart', JSON.stringify(cart)); } catch (e) {} }
  add(line) {
    const cart = [...this.state.cart];
    const i = cart.findIndex(c => c.key === line.key);
    if (i >= 0) cart[i] = { ...cart[i], qty: cart[i].qty + line.qty }; else cart.push(line);
    this.saveCart(cart);
    if (this.state.sent) this.setState({ sent: false });
    clearTimeout(this.tt);
    this.setState(st => ({ toast: line.qty > 1 ? line.name + ' × ' + line.qty : line.name, bump: st.bump + 1 }));
    this.tt = setTimeout(() => this.setState({ toast: '' }), 2600);
  }
  addSimple(it) { this.add({ key: it.id, name: it.name, img: it.img || '', unit: it.price, qty: 1, mods: '' }); }
  changeQty(key, d) {
    const cart = this.state.cart.map(c => c.key === key ? { ...c, qty: c.qty + d } : c).filter(c => c.qty > 0);
    this.saveCart(cart);
  }
  openProduct(id) { this.setState({ pid: id, removed: [], adds: [], qty: 1 }); }
  toggleIn(key, val) { this.setState(s => ({ [key]: s[key].includes(val) ? s[key].filter(x => x !== val) : [...s[key], val] })); }

  async refreshPublic(){try{const r=await fetch('/buhgerz-demo/api/public');if(!r.ok)return;syncPublic(await r.json());this.forceUpdate();this.requestQuote();}catch{}}
  orderPayload(){const s=this.state;return {items:s.cart.map(c=>{const parts=c.key.split('|');return {id:parts[0],qty:c.qty,removed:parts[1]?parts[1].split(','):[],added:(parts[2]?parts[2].split(','):[]).map(name=>PUB.addons.find(a=>a.name===name)?.id||name)};}),mode:s.mode,zoneId:s.zoneId,pay:s.pay,coupon:s.coupon,points:s.points};}
  async requestQuote(){const payload=this.orderPayload(),sig=JSON.stringify(payload);this.lastQuoteSignature=sig;if(!payload.items.length){this.setState({quote:null,quoteError:'',quoting:false});return;}this.setState({quoting:true});try{const r=await fetch('/buhgerz-demo/api/orders/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const value=await r.json();if(sig!==JSON.stringify(this.orderPayload()))return;if(!r.ok)throw new Error(value.error);this.setState({quote:value,quoteError:'',quoting:false});}catch(e){if(sig===JSON.stringify(this.orderPayload()))this.setState({quote:null,quoteError:e.message==='Failed to fetch'?'Не удалось проверить сумму. Проверьте соединение.':e.message,quoting:false});}}
  async submit(){
    const s=this.state;if(s.sending)return;
    if(!s.name.trim())return this.setState({error:'Укажите имя'});
    if(s.phone.replace(/\D/g,'').length!==11)return this.setState({error:'Укажите телефон полностью: +7 (___) ___-__-__'});
    if(s.mode==='delivery'&&!s.address.trim())return this.setState({error:'Укажите адрес доставки'});
    if(!s.consent)return this.setState({error:'Отметьте согласие на обработку персональных данных'});
    if(!PUB.opening.open)return this.setState({error:PUB.opening.message});
    if(s.quoting||!s.quote){this.requestQuote();return this.setState({error:s.quoteError||'Дождитесь расчёта суммы'});}
    const payload={...this.orderPayload(),name:s.name.trim(),phone:s.phone,address:s.address.trim(),comment:s.comment.trim(),consent:true,expectedTotal:s.quote.total};const fingerprint=JSON.stringify(payload);let attempt;
    try{attempt=JSON.parse(sessionStorage.getItem('buhgerz_pending')||'null');}catch{}
    if(!attempt||attempt.fingerprint!==fingerprint){attempt={fingerprint,requestKey:crypto.randomUUID(),receipt:crypto.randomUUID()+crypto.randomUUID()};try{sessionStorage.setItem('buhgerz_pending',JSON.stringify(attempt));}catch{}}
    this.setState({sending:true,error:''});
    const popup=null;if(popup){try{popup.opener=null;popup.document.body.textContent='Сохраняем заказ BUHGERZ…';}catch{}}
    try{const guest=await(await fetch('/buhgerz-demo/api/guest/session')).json();const response=await fetch('/buhgerz-demo/api/orders',{method:'POST',headers:{'Content-Type':'application/json','X-CSRF-Token':guest.csrf||''},body:JSON.stringify({...payload,requestKey:attempt.requestKey,receipt:attempt.receipt})});const result=await response.json();if(!response.ok){if(response.status===409)this.requestQuote();throw new Error(result.error);}
      try{const history=JSON.parse(localStorage.getItem('buhgerz_receipts')||'[]');if(!history.some(x=>x.id===result.order.id))history.unshift({id:result.order.id,receipt:attempt.receipt});localStorage.setItem('buhgerz_receipts',JSON.stringify(history.slice(0,100)));sessionStorage.removeItem('buhgerz_pending');}catch{}
      this.saveCart([]);this.setState({error:'',sent:true,lastLink:result.whatsapp,orderId:result.order.id,comment:'',sending:false});if(popup)popup.location.replace(result.whatsapp);
    }catch(e){if(popup)popup.close();this.setState({sending:false,error:e.message==='Failed to fetch'?'Заказ не подтверждён сервером. Повторите попытку — дубликат не создастся.':e.message});}
  }

  renderVals() {
    const s = this.state;
    const src = s.tab === 'burgers' ? BURGERS : OTHER[s.tab];
    const items = src.map(it => ({
      name: it.name, desc: it.desc, priceLabel: fmt(it.price), img: R(it.img) || '', hasImg: !!it.img, hit: !!it.hit,
      anim: s.spin[it.id] ? `bz-spin-${s.spin[it.id] % 2 ? 'a' : 'b'} .6s cubic-bezier(.3,1.4,.5,1)` : 'none',
      onOpen: () => s.tab === 'burgers' ? this.openProduct(it.id) : this.addSimple(it),
      onAdd: () => {
        this.setState(st => ({ spin: { ...st.spin, [it.id]: (st.spin[it.id] || 0) + 1 } }));
        if (s.tab === 'burgers') this.add({ key: it.id + '||', name: it.name, img: it.img, unit: it.price, qty: 1, mods: '' }); else this.addSimple(it);
      },
    }));
    const tabs = TABS.map(([id, label]) => {
      const on = s.tab === id;
      return { label, bg: on ? '#e30613' : 'transparent', color: on ? '#fff' : '#0e0e0f', border: on ? '#e30613' : '#d9d2c8', onClick: () => this.setState({ tab: id }) };
    });

    const b = BURGERS.find(x => x.id === s.pid);
    let p = {};
    if (b) {
      const addSum = ADDONS.filter(([n,,id]) => b.addonIds.includes(id) && s.adds.includes(n)).reduce((a, [, pr]) => a + pr, 0);
      const unit = b.price + addSum;
      p = {
        name: b.name, img: R(b.img), desc: b.desc, priceLabel: fmt(b.price), qty: s.qty, totalLabel: fmt(unit * s.qty),
        ingredients: b.ing.map(label => { const r = s.removed.includes(label); return { label, removed: r, bg: r ? 'transparent' : '#fff', color: r ? '#a39d95' : '#0e0e0f', deco: r ? 'line-through' : 'none', onClick: () => this.toggleIn('removed', label) }; }),
        addons: ADDONS.filter(a=>b.addonIds.includes(a[2])).map(([label, pr]) => { const on = s.adds.includes(label); return { label, on, priceLabel: '+' + pr + ' ₽', mark: on ? '✓' : '', bg: on ? '#fff1f1' : '#fff', border: on ? '#e30613' : '#e4ded5', boxBg: on ? '#e30613' : 'transparent', boxBorder: on ? '#e30613' : '#c9c1b6', onClick: () => this.toggleIn('adds', label) }; }),
        onInc: () => this.setState({ qty: s.qty + 1 }),
        onDec: () => this.setState({ qty: Math.max(1, s.qty - 1) }),
        onAdd: () => {
          const removed = b.ing.filter(x => s.removed.includes(x));
          const adds = ADDONS.filter(a=>b.addonIds.includes(a[2])).map(a=>a[0]).filter(x => s.adds.includes(x));
          const mods = [removed.length ? 'без: ' + removed.join(', ').toLowerCase() : '', adds.length ? '+ ' + adds.join(', ').toLowerCase() : ''].filter(Boolean).join('; ');
          this.add({ key: b.id + '|' + removed.join(',') + '|' + adds.join(','), name: b.name, img: b.img, unit, qty: s.qty, mods, without: removed.join(', ').toLowerCase(), extra: adds.join(', ').toLowerCase() });
          this.setState({ pid: null });
        },
      };
    }

    const total = s.cart.reduce((a, c) => a + c.unit * c.qty, 0);
    const count = s.cart.reduce((a, c) => a + c.qty, 0);
    const setF = k => e => this.setState({ [k]: e.target.value, error: '' });
    const seg = on => ({ bg: on ? '#0e0e0f' : 'transparent', color: on ? '#fff' : '#0e0e0f' });

    return {
      comboName:OTHER.combo[0]?.name||'Комбо',comboDesc:OTHER.combo[0]?.desc||'Скоро в меню',comboPrice:OTHER.combo[0]?fmt(OTHER.combo[0].price):'',comboImage:R(OTHER.combo[0]?.img||'assets/carne-royal.webp'),hasCombo:!!OTHER.combo[0],
      orderId:s.orderId,submitLabel:s.sending?'Сохраняем заказ…':s.quoting?'Рассчитываем…':'Сохранить демо-заказ',
      quoteDetails:s.quote?['Блюда: '+fmt(s.quote.subtotal),s.quote.discount?'скидка: −'+fmt(s.quote.discount):'',s.quote.spent?'баллами: −'+fmt(s.quote.spent):'',s.mode==='delivery'?'доставка: '+fmt(s.quote.delivery):'',...s.quote.gifts.map(g=>'подарок: '+g.name)].filter(Boolean).join(' · '):'',
      openingMessage:PUB.opening.message,isClosed:!PUB.opening.open,pickupAddress:PUB.settings.address,pickupEta:PUB.delivery.pickupEta,deliveryEta:PUB.delivery.eta,phoneDisplay:PUB.settings.phone,phoneHref:'tel:+'+PUB.settings.whatsapp,
      mapSrc:'https://maps.google.com/maps?q='+encodeURIComponent('Ачхой-Мартан, '+PUB.settings.address)+'&z=16&output=embed',mapLink:'https://yandex.ru/maps/?text='+encodeURIComponent('Ачхой-Мартан, '+PUB.settings.address),
      hoursLabel:PUB.hours.enforce?'По расписанию':'Уточняйте при заказе',hoursRows:PUB.hours.days.map((d,i)=>({label:['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][i],value:d.off?'Выходной':d.open+' — '+d.close})),paymentsLabel:[PUB.settings.cash?'Наличные':'',PUB.settings.transfer?'Перевод':''].filter(Boolean).join(' / '),
      zones:PUB.delivery.zones.map(z=>({id:z.id,name:z.name,priceLabel:fmt(z.price)})),zoneId:s.zoneId,onZone:e=>this.setState({zoneId:e.target.value}),coupon:s.coupon,onCoupon:e=>this.setState({coupon:e.target.value.toUpperCase(),error:''}),points:s.points,onPoints:e=>this.setState({points:Math.max(0,Number(e.target.value)||0)}),canSpend:PUB.loyalty.enabled&&window.BUHGERZ_GUEST?.authenticated,
      deliveryDisabled:!PUB.delivery.enabled,pickupDisabled:!PUB.delivery.pickup,cashDisabled:!PUB.settings.cash,transferDisabled:!PUB.settings.transfer,
      navTop: s.scrolled ? '10px' : '0px',
      navBg: s.scrolled ? 'rgba(14,14,15,.92)' : 'rgba(14,14,15,0)',
      navShadow: s.scrolled ? '0 12px 32px rgba(0,0,0,.35)' : 'none',
      tabs, items,
      insta: INSTA.map((g, i) => { const on = s.sound === i; return { ...g, src: R(g.src), idx: i, on, label: on ? 'Выключить звук' : 'Включить звук', path: on ? SOUND_ON : SOUND_OFF, bg: on ? '#e30613' : 'rgba(14,14,15,.62)', onSound: e => { e.preventDefault(); e.stopPropagation(); this.setSound(i); } }; }),
      reviews: REVIEWS.slice(0,s.reviewLimit||3),reviewsDemo:REVIEW_VIEW.demo,reviewAverage:REVIEW_VIEW.average,reviewCount:REVIEW_VIEW.countLabel,reviewStars:REVIEW_VIEW.stars,
      moreReviews:REVIEWS.length>(s.reviewLimit||3),showMoreReviews:()=>this.setState({reviewLimit:(s.reviewLimit||3)+3}),
      faqs: FAQS.map(([q, a], i) => { const open = s.faq === i; return { q, a, open, expanded: open ? 'true' : 'false', icon: open ? '−' : '+', iconBg: open ? '#e30613' : '#efe8de', iconColor: open ? '#fff' : '#0e0e0f', onClick: () => this.setState({ faq: open ? -1 : i }) }; }),
      waLink: `https://wa.me/${PHONE}?text=${encodeURIComponent('Здравствуйте! Хочу сделать заказ в BUHGERZ')}`,
      addCombo: () => OTHER.combo[0]?this.addSimple(OTHER.combo[0]):this.setState({toast:"Комбо сейчас недоступно"}),
      videoRef: this.videoRef,
      soundLabel: s.sound === 'about' ? 'Без звука' : 'Со звуком',
      soundPath: s.sound === 'about' ? SOUND_ON : SOUND_OFF,
      toggleSound: () => this.setSound('about'),
      productOpen: !!b, p, closeProduct: () => this.setState({ pid: null }),
      cartOpen: s.cartOpen, openCart: () => this.setState({ cartOpen: true, toast: '' }), closeCart: () => this.setState({ cartOpen: false }),
      onOrderNav: () => count ? this.setState({ cartOpen: true }) : window.scrollTo({ top: document.getElementById('menu').offsetTop - 70, behavior: 'smooth' }),
      count, hasCount: count > 0, cartEmpty: !s.cart.length && !s.sent, sent: s.sent, lastLink: s.lastLink, newOrder: () => this.setState({ sent: false, cartOpen: false }), cartFilled: s.cart.length > 0, totalLabel:s.quote?fmt(s.quote.total):fmt(total),
      lines: s.cart.map((c,i) => ({ name:s.quote?.items[i]?.name||c.name,img:R(c.img),hasImg:!!c.img,mods:c.mods,hasMods:!!c.mods,qty:c.qty,priceLabel:fmt((s.quote?.items[i]?.unit??c.unit)*c.qty), onInc: () => this.changeQty(c.key, 1), onDec: () => this.changeQty(c.key, -1), onRemove: () => this.changeQty(c.key, -c.qty) })),
      isDelivery: s.mode === 'delivery', isPickup: s.mode === 'pickup',
      segDelivery: seg(s.mode === 'delivery'), segPickup: seg(s.mode === 'pickup'),
      setDelivery: () => this.setState({ mode: 'delivery' }), setPickup: () => this.setState({ mode: 'pickup' }),
      f: { name: s.name, phone: s.phone, address: s.address, comment: s.comment },
      onName: setF('name'), onPhone: e => this.setState({ phone: maskPhone(e.target.value), error: '' }), onAddress: setF('address'), onComment: setF('comment'),
      segCash: seg(s.pay === 'cash'), segTransfer: seg(s.pay === 'transfer'),
      setCash: () => this.setState({ pay: 'cash' }), setTransfer: () => this.setState({ pay: 'transfer' }),
      toggleConsent: () => this.setState({ consent: !s.consent, error: '' }), consentAria: s.consent ? 'true' : 'false', consentMark: s.consent ? '✓' : '',
      consentBg: s.consent ? '#e30613' : '#fff', consentBorder: s.consent ? '#e30613' : '#b9b1a6',
      docOpen: !!s.doc, doc: s.doc ? DOCS[s.doc] : { title: '', paras: [] },
      openPolicy: () => this.setState({ doc: 'policy' }), openConsent: () => this.setState({ doc: 'consent' }), closeDoc: () => this.setState({ doc: null }),
      hasError:!!(s.error||s.quoteError),error:s.error||s.quoteError,submit: () => this.submit(),
      hasToast: !!s.toast, toast: s.toast,
      cartAnim: s.bump ? `bz-bump-${s.bump % 2 ? 'a' : 'b'} .5s ease` : 'none',
      cartSummary: count ? `${count} ${plural(count)} · ${fmt(total)}` : 'Корзина пуста',
    };
  }
}
