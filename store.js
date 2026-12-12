'use strict';
const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const asset=name=>name;
const findItem=id=>inventory.find(p=>p.id===id);
const money=n=>new Intl.NumberFormat('ru-RU',{useGrouping:true}).format(n)+' ₽';
const pad=n=>String(n).padStart(2,'0');
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const external=(path,title)=>`<a class="under" href="https://odc-archive.com/${path}" target="_blank" rel="noopener noreferrer">${title} ${icon('out')}</a>`;
const btn=(action,title,arrow='right')=>`<button class="btn" data-act="${action}">${title} ${icon(arrow)}</button>`;
const control=(key,label,shape,attributes='')=>`<button class="icon" aria-label="${label}" data-act="${key}" ${attributes}>${icon(shape)}</button>`;
const drawer=$('#drawer'), panel=$('#panel'), hero=$('#top');
let category='all', sort='default', slide=0, product, size, shot, from, query='', timer;
function read(key){
  try{
    const list=JSON.parse(localStorage.getItem('odc-demo-v1:'+key));
    if(Array.isArray(list)) return list;
  }catch{}
  return [];
}
const saved=new Set(read('saved').filter(findItem));
const cart=read('cart').filter(row=>findItem(row?.id)?.sizes.includes(row.size)&&Number.isInteger(row.qty)&&row.qty>0&&row.qty<=99);
function update(){
  $('#counter').textContent=cart.reduce((total,row)=>total+row.qty,0);
  $('.basket').setAttribute('aria-label','Корзина, товаров '+$('#counter').textContent);
  $('.like-nav').classList.toggle('has',saved.size>0);
  try{
    localStorage.setItem('odc-demo-v1:cart',JSON.stringify(cart));
    localStorage.setItem('odc-demo-v1:saved',JSON.stringify([...saved]));
  }catch{}
}
function notify(text){
  const n=$('#notice');
  n.textContent=text;
  n.classList.add('show');
  clearTimeout(timer);
  timer=setTimeout(()=>n.classList.remove('show'),2000);
}

const channels=[
  ['Коллекция','Cinema Club','Смотреть коллекцию','cinema'],
  ['Архив','Santa Muerte','Открыть лукбук','look'],
  ['Москва','Шоурум','Как добраться','room']
];
function channel(i){
  slide=(i+channels.length)%channels.length;
  const [caption,title,action,key]=channels[slide];
  all('.frames img').forEach((el,j)=>{
    el.classList.toggle('active',slide===j);
    el.setAttribute('aria-hidden',slide!==j);
  });
  all('[data-channel]').forEach((el,j)=>el.setAttribute('aria-pressed',j===slide));
  $('#eyebrow').textContent=caption;
  $('h1').textContent=title;
  $('#slideNumber').textContent=pad(slide+1);
  $('#mainAction').innerHTML=action+' '+icon(key==='look'?'right':'down');
  $('#mainAction').dataset.act=key;
  hero.classList.remove('switching');
  void hero.offsetWidth;
  hero.classList.add('switching');
}
function swipe(el,move){
  let x,y;
  el.addEventListener('touchstart',e=>{
    x=e.touches.length===1?e.touches[0].clientX:null;
    y=e.touches[0].clientY;
  },{passive:true});
  el.addEventListener('touchend',e=>{
    if(x===null)return;
    const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
    if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.5))move(dx<0?1:-1);
    x=null;
  },{passive:true});
}
swipe(hero,d=>channel(slide+d));
document.addEventListener('keydown',e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.altKey||e.ctrlKey||e.metaKey)return;
  if(drawer.open){
    if(drawer.dataset.page==='product')showShot(1-shot);
  }else if(hero.getBoundingClientRect().bottom>innerHeight/2)channel(slide+(e.key==='ArrowRight'?1:-1));
});
function header(){ $('#header').classList.toggle('scrolled',scrollY>35); }
window.addEventListener('scroll',header,{passive:true});
header();
const story=$('.words');
if('IntersectionObserver' in window){
  const observer=new IntersectionObserver(entries=>{
    if(entries[0].isIntersecting){
      all('.words span').forEach(el=>el.classList.add('lit'));
      observer.disconnect();
    }
  },{threshold:.3});
  story.innerHTML=story.textContent.split(' ').map((word,i)=>`<span style="transition-delay:${i*85}ms">${word}</span>`).join(' ');
  observer.observe(story);
}

function picture(p,n=0,classes=''){
  const detail=n===1&&['blank','resist','bullet'].includes(p.id);
  return `<img class="${detail?'detail':'object'} ${classes}" src="${asset(p.id+n+'.webp')}" alt="${p.name} · ${p.view[n]}" draggable="false">`;
}
function like(p){
  return `<button class="icon heart" data-act="heart" data-id="${p.id}" aria-pressed="${saved.has(p.id)}" aria-label="${p.name} в избранном">${icon('heart')}</button>`;
}
const sorts={default:'По умолчанию',up:'Сначала дешевле',down:'Сначала дороже'};
function grid(){
  const list=inventory.filter(p=>category==='all'||category===p.category||(category==='cinema'&&p.line==='Cinema Club'));
  if(sort!=='default')list.sort((a,b)=>(a.price-b.price)*(sort==='up'?1:-1));
  all('[data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===category));
  $('#total').textContent=pad(list.length);
  $('#sortButton').firstChild.nodeValue=(sort==='default'?'Сортировка':sorts[sort])+' ';
  $('#grid').innerHTML=list.map(p=>`<article class="product">
    <button class="product-main" data-act="product" data-id="${p.id}" aria-label="${p.kind} ${p.name}, ${money(p.price)}">
      <span class="portrait">${picture(p)}${picture(p,1,'second')}</span>
      <span class="item-desc"><span>${p.name}</span><span class="price">${money(p.price)}</span></span>
      <span class="secondary">${p.kind} · ${p.color}</span>
    </button>${like(p)}</article>`).join('');
}
function close(){
  if(!drawer.open)return;
  $('video')?.pause();
  drawer.close();
  panel.replaceChildren();
}
drawer.addEventListener('cancel',e=>{ e.preventDefault(); close(); });
drawer.addEventListener('click',e=>{
  if(e.target===drawer && e.clientX<drawer.getBoundingClientRect().left)close();
});
function go(target,cat){
  close();
  if(cat){category=cat;grid();}
  requestAnimationFrame(()=>$('#'+target).scrollIntoView());
}
function openPage(page,title,content,back='',focus='[data-act="close"]'){
  $('video')?.pause();
  drawer.dataset.page=page;
  panel.innerHTML=`<div class="drawer-top">${back?control(back,'Назад','left'):''}<h2 id="dialogTitle">${title}</h2>${control('close','Закрыть','close')}</div>${content}`;
  if(!drawer.open)drawer.showModal();
  drawer.scrollTop=0;
  panel.querySelector(focus)?.focus({preventScroll:true});
}
function side(page,title,content,back='',focus){
  openPage(page,title,`<div class="inner">${content}</div>`,back,focus);
}
function collections(){
  side('collections','Коллекции',
    ['cinema','look'].map((act,i)=>`<button class="drawer-link" data-act="${act}">
    <img src="${asset(i?'santa.webp':'cinema.webp')}" alt=""><span class="row">${channels[i][1]}${icon('right')}</span></button>`).join('')+
    btn('catalog','Все вещи'));
}
function lookbook(){
  side('look','Santa Muerte',`<article class="look">
    <p class="secondary">Из архива ODC</p>
    <img src="${asset('santa.webp')}" alt="Съёмка Santa Muerte">
    <h3 class="heading-3">Santa Muerte</h3>
    <p>Мексиканская символика в графике ODC. В центре съёмки — рисунок на спине.</p>
    <img src="${asset('street.jpg')}" alt="Принт на спине крупным планом">
    <p>${external('santamuerte','Вся съёмка на сайте ODC')}</p>
    ${btn('catalog','В каталог')}</article>`,'collections');
}
function empty(title,body){
  return `<div class="empty"><strong>${title}</strong><p>${body}</p>${btn('catalog','В каталог')}</div>`;
}
function results(items,none){
  return items.length?items.map(p=>`<button class="line" data-act="product" data-id="${p.id}">
    <span class="mini">${picture(p)}</span><span class="line-text"><strong>${p.name}</strong>
    <span class="secondary">${p.kind} · ${p.color}</span><span class="price">${money(p.price)}</span></span>${icon('right')}</button>`).join(''):none;
}
function showSearch(reset=false){
  if(reset)query='';
  side('search','Поиск',`<input class="searchfield" type="search" aria-label="Поиск по каталогу" placeholder="Название, вещь или цвет" autocomplete="off">
    <div class="lines" aria-live="polite"></div>`,'','.searchfield');
  const field=$('.searchfield');
  field.value=query;
  const filter=()=>{
    query=field.value;
    const normalize=s=>s.toLowerCase().replaceAll('ё','е');
    const words=normalize(query.trim()).split(/\s+/);
    const aliases={taxi:'такси драйвер кино',rocky:'рокки кино',bullet:'буллет пуля кино',loud:'лауд культ толстовка',blank:'бланк зип толстовка',resist:'резистанс свитер',liner:'лайнер двусторонняя',vest:'лауд культ жилетка'};
    const list=inventory.filter(p=>words.every(w=>normalize([p.kind,p.name,p.line,p.color,aliases[p.id]].join(' ')).includes(w)));
    $('.lines').innerHTML=results(list,empty('Ничего не нашли','Попробуй «футболка», «худи» или «Rocky».'));
  };
  field.oninput=filter;
  filter();
}
function showShot(n){
  shot=n;
  $('.photo').classList.remove('enlarged');
  $('.photo').setAttribute('aria-pressed',false);
  $('.photo').innerHTML=picture(product,shot);
  $('.photo-caption').textContent=product.view[shot];
  all('.shot').forEach((b,i)=>b.setAttribute('aria-pressed',i===shot));
}
function detail(p){
  product=p;
  from=drawer.open?drawer.dataset.page:'';
  size=p.sizes.length===1?p.sizes[0]:'';
  openPage('product',p.kind+' '+p.name,`<div class="details">
    <div class="gallery">
      <button class="photo" data-act="zoom" aria-label="Увеличение фото"></button>
      ${like(p)}
      <div class="photo-nav">${p.view.map((caption,n)=>`<button class="shot" data-act="shot" data-n="${n}" aria-label="${caption}">${picture(p,n)}</button>`).join('')}
        <span class="photo-caption" aria-live="polite"></span></div>
    </div>
    <div class="info"><span class="meta">${p.kind} · ${p.color}</span><h3 class="heading-3">${p.name}</h3>
      <span class="price">${money(p.price)}</span>
      <div class="row size-title">Размер <button data-act="guide" aria-expanded="false">Как выбрать</button></div>
      <p id="guide" hidden>Измерь любимую вещь от подмышки до подмышки и от плеча до низа. Сверь значения с замерами модели у бренда.<br>${external(p.link,'Перейти к модели на ODC')}</p>
      <fieldset class="sizes" aria-label="Размер">${p.sizes.map(s=>`<button data-act="size" aria-pressed="${size===s}">${s}</button>`).join('')}</fieldset>
      <div class="message" aria-live="polite" hidden></div>${btn('add','В корзину','bag')}
      <p>${p.detail}</p><details><summary>Материалы</summary><p>${p.fabric}</p></details>
      <details><summary>Доставка и самовывоз</summary><p>Забрать вещь можно в шоуруме в Москве. Текущие условия доставки доступны на сайте бренда.</p><p>${external('deliveryandpayment','Условия ODC')}</p></details>
      <div class="subnote">Демо. Цена и размеры могут отличаться от каталога ODC.</div>
    </div></div>`,from==='search'?'backSearch':from);
  showShot(0);
  swipe($('.photo'),()=>showShot(1-shot));
}
function add(){
  const match=cart.find(r=>r.id===product.id&&r.size===size);
  if(!size||match?.qty>=99){
    const msg=$('.message');
    msg.hidden=false;
    msg.textContent=size?'В корзине уже 99 штук этого размера.':'Сначала выбери размер';
    if(!size)$('.sizes button').focus({preventScroll:true});
    return;
  }
  if(match)match.qty++;
  else cart.push({id:product.id,size,qty:1});
  update();
  showCart();
}
const sum=()=>cart.reduce((n,r)=>n+findItem(r.id).price*r.qty,0);
function showCart(keep=false){
  const pos=drawer.scrollTop;
  const focus=keep?document.activeElement?.dataset:null;
  if(!cart.length)return side('cart','Корзина',empty('Корзина пуста','Открой карточку вещи и выбери размер.'));
  const lines=cart.map(({id,size,qty},i)=>{
    const p=findItem(id);
    return `<article class="line cartline">
      <button class="mini" data-act="product" data-id="${id}" aria-label="${p.name}">${picture(p)}</button>
      <div class="line-text"><strong>${p.name}</strong>
      <span class="secondary">${p.color} · ${size}</span>
      <div class="tools-cart">${control('less','Уменьшить','minus',`data-i="${i}"`)}<span>${qty}</span>
      ${control('more','Увеличить','plus',`data-i="${i}" ${qty>=99?'disabled':''}`)}</div>
      <span class="price">${money(p.price*qty)}</span></div>
      <button class="icon remove" data-act="remove" data-i="${i}" aria-label="Удалить ${p.name}">${icon('close')}</button></article>`;
  }).join('');
  openPage('cart','Корзина',`<div class="inner">${lines}</div><div class="summary-foot">
    <div class="summary" aria-live="polite">Итого<span class="price">${money(sum())}</span></div>
    ${btn('demo','К оформлению · Демо')}<div class="subnote">Это прототип. Оплата отключена, заказ не будет отправлен.</div>
    <button class="muted-link" data-act="continue">Продолжить покупки</button></div>`);
  if(keep){
    drawer.scrollTop=pos;
    if(focus?.i)panel.querySelector(`[data-i="${focus.i}"][data-act="${focus.act}"]`)?.focus({preventScroll:true});
  }
}
function demo(){
  side('demo','Оформление · Демо',`<p class="secondary">Товары в корзине</p>
    ${cart.map(r=>`<p>${findItem(r.id).name} · ${r.size} × ${r.qty}</p>`).join('')}
    <div class="summary">Итого <span class="price">${money(sum())}</span></div>
    <p>Это демонстрация магазина. Заказ не отправлен, деньги не списаны. Вещи остались в корзине.</p>
    <p>${external('','Официальный магазин ODC')}</p>${btn('cart','Вернуться в корзину','left')}`,'cart');
}
function help(){
  side('help','Покупателям',`<p>Это независимый дизайн-концепт магазина ODC.</p>
    <details open><summary>Как купить вещь?</summary><p>Заказы принимает сам бренд. Перед покупкой проверь наличие и стоимость.</p><p>${external('','Магазин ODC')}</p></details>
    <details><summary>Где примерить?</summary><p>Москва, Малая Семёновская, д. 5, стр. 10. Ежедневно с 13:00 до 21:00.</p><p><button class="under" data-act="room">Показать шоурум ${icon('right')}</button></p></details>
    <details><summary>Доставка и оплата</summary><p>${external('deliveryandpayment','Условия на сайте ODC')}</p></details>
    <details><summary>О прототипе</summary><p>Фотографии вещей, видео и логотип взяты с сайта ODC. Обложка Cinema Club создана с помощью ИИ специально для концепта. Товары и избранное сохраняются в этом браузере.</p></details>`);
}

document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');
  if(!b)return;
  const {act,channel:n,cat,id,i}=b.dataset;
  if(b.hasAttribute('data-reset')){category='all';grid();}
  if(b.matches('a[href^="#"]')&&drawer.open)close();
  if(n!==undefined)return channel(Number(n));
  if(cat){category=cat;return grid();}
  switch(act){
    case 'close':return close();
    case 'next':return channel(slide+1);
    case 'prev':return channel(slide-1);
    case 'room':return go('room');
    case 'cinema':return go('catalog','cinema');
    case 'catalog':return go('catalog','all');
    case 'continue':return go('catalog');
    case 'menu':return side('menu','Меню',`<nav class="full-nav">
      <button data-act="catalog">Каталог</button><button data-act="collections">Коллекции</button>
      <button data-act="search">Поиск</button><a href="#about">О бренде</a>
      <button data-act="room">Шоурум</button><button data-act="help">Покупателям</button>
      ${external('','Сайт ODC')}</nav>`);
    case 'collections':return collections();
    case 'look':return lookbook();
    case 'film':
      openPage('film','Фильм ODC',`<video controls playsinline autoplay muted preload="auto" poster="${asset('studio.webp')}" src="${asset('odc.mp4')}"></video>`);
      $('video').onerror=()=>side('film','Фильм ODC',`<p>Видео недоступно в этом браузере.</p>${external('','Открыть сайт ODC')}`);
      $('video').play().catch(()=>{});
      return;
    case 'sort':return side('sort','Сортировка',Object.entries(sorts).map(([v,t])=>`<button class="sort-opt" data-act="order" data-order="${v}" aria-pressed="${sort===v}">${t}${sort===v?icon('tick'):''}</button>`).join(''));
    case 'order':sort=b.dataset.order;grid();return close();
    case 'heart':
      if(saved.has(id))saved.delete(id);else saved.add(id);
      all(`.heart[data-id="${id}"]`).forEach(el=>el.setAttribute('aria-pressed',saved.has(id)));
      if(!drawer.open)notify(saved.has(id)?'Добавлено в избранное':'Удалено из избранного');
      return update();
    case 'saved':return side('saved','Избранное',`<div class="lines">${results([...saved].map(findItem),empty('Пока пусто','Нажми на сердечко у понравившейся вещи.'))}</div>`);
    case 'search':return showSearch(true);
    case 'backSearch':return showSearch();
    case 'product':return detail(findItem(id));
    case 'zoom':
      b.setAttribute('aria-pressed',b.classList.toggle('enlarged'));
      if(e.detail){
        const r=b.getBoundingClientRect();
        b.firstElementChild.style.transformOrigin=`${e.clientX-r.left}px ${e.clientY-r.top}px`;
      }
      return;
    case 'shot':return showShot(Number(b.dataset.n));
    case 'guide':$('#guide').hidden=!$('#guide').hidden;b.setAttribute('aria-expanded',!$('#guide').hidden);return;
    case 'size':
      size=b.textContent;
      $('.message').hidden=true;
      return all('.sizes button').forEach(el=>el.setAttribute('aria-pressed',el===b));
    case 'add':return add();
    case 'less':case 'more':case 'remove':
      if(act==='remove'||(act==='less'&&cart[i].qty===1))cart.splice(Number(i),1);
      else cart[i].qty+=act==='more'?1:-1;
      update();return showCart(true);
    case 'cart':return showCart();
    case 'demo':return demo();
    case 'help':return help();
  }
});
grid();
update();
