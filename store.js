'use strict';
const $=q=>document.querySelector(q);
const all=q=>[...document.querySelectorAll(q)];
const asset=name=>name;
const findItem=id=>inventory.find(p=>p.id===id);
const money=n=>new Intl.NumberFormat('ru-RU',{useGrouping:true}).format(n)+' ₽';
const pad=n=>String(n).padStart(2,'0');
const icon=name=>`<svg aria-hidden="true"><use href="#${name}"/></svg>`;
const btn=(action,title,arrow='right')=>`<button class="btn" data-act="${action}">${title} ${icon(arrow)}</button>`;
const control=(key,label,shape,attributes='')=>`<button class="icon" aria-label="${label}" data-act="${key}" ${attributes}>${icon(shape)}</button>`;
const drawer=$('#drawer'), panel=$('#panel'), hero=$('.hero');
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
  ['Коллекция','Santa Muerte','Смотреть коллекцию','look'],
  ['Архив','Summer ’25','Открыть лукбук','summer'],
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
  $('#mainAction').innerHTML=action+' '+icon(key==='room'?'down':'right');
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
  if(e.target.type==='range')return;
  if(viewer.open)return changeFrame(e.key==='ArrowRight'?1:-1);
  if(drawer.open){
    if(drawer.dataset.page==='product')showShot(shot+(e.key==='ArrowRight'?1:-1));
  }else if(!tv.inert&&scrollY<transmission.offsetHeight-innerHeight*.55)tuneTV((tvChannel+(e.key==='ArrowRight'?1:2))%3);
  else if(hero.getBoundingClientRect().bottom>innerHeight/2)channel(slide+(e.key==='ArrowRight'?1:-1));
});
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

function picture(p,n=0,classes='',lazy=false){
  return `<img class="${p.full[n]?'detail':'object'} ${classes}" src="${asset(p.files[n])}" ${lazy?'loading="lazy" decoding="async"':''} alt="${p.name} · ${p.view[n]}" draggable="false">`;
}
function like(p){
  return `<button class="icon heart" data-act="heart" data-id="${p.id}" aria-pressed="${saved.has(p.id)}" aria-label="${p.name} в избранном">${icon('heart')}</button>`;
}
const sorts={default:'По умолчанию',up:'Сначала дешевле',down:'Сначала дороже'};
const canHover=matchMedia('(min-width:821px) and (hover:hover) and (pointer:fine)');
const categories={all:'Все вещи',tees:'Футболки',long:'Лонгсливы',sweats:'Худи и свитшоты',shirts:'Рубашки',outer:'Куртки и жилеты',pants:'Брюки',shorts:'Шорты',women:'Женское',kids:'Детское',accessories:'Аксессуары',jewelry:'Украшения',gift:'Сертификаты',sale:'Скидки'};
const lines=Object.fromEntries(inventory.filter(p=>p.series).map(p=>[p.series,p.line]));
const matchesCategory=(p,key)=>key==='all'||p.category===key||p.series===key||(key==='women'&&p.women)||(key==='sale'&&p.sale);
const countItems=key=>inventory.filter(p=>matchesCategory(p,key)).length;
function categoriesPanel(){
  const rows=Object.entries(categories).map(([key,title])=>`<button class="sort-opt" data-cat="${key}" aria-pressed="${category===key}">${title}<span class="code">${countItems(key)}</span></button>`).join('');
  side('categories','Категории',rows);
}
let shown=8;
function grid(append=false){
  const list=inventory.filter(p=>matchesCategory(p,category));
  if(sort!=='default')list.sort((a,b)=>(a.price-b.price)*(sort==='up'?1:-1));
  all('.filters [data-cat]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cat===category));
  const applied=$('#applied');
  applied.hidden=category==='all';
  applied.innerHTML=(categories[category]||lines[category])+' '+icon('close');
  applied.setAttribute('aria-label','Сбросить фильтр «'+(categories[category]||lines[category])+'»');
  $('#total').textContent=pad(list.length);
  $('#sortButton').firstChild.nodeValue=(sort==='default'?'Сортировка':sorts[sort])+' ';
  const start=append?shown:0;
  if(append)shown+=12;
  const html=list.slice(start,shown).map(p=>`<article class="product">
    <button class="product-main" data-act="product" data-id="${p.id}" aria-label="${p.kind} ${p.name}, ${money(p.price)}">
      <span class="portrait">${picture(p,0,'',true)}${canHover.matches&&p.files.length>1?picture(p,1,'second',true):''}</span>
      <span class="item-desc"><span>${p.name}</span><span class="price">${money(p.price)}</span></span>
      <span class="secondary">${p.kind} · ${p.color}</span>
    </button>${like(p)}</article>`).join('');
  if(append)$('#grid').insertAdjacentHTML('beforeend',html);
  else $('#grid').innerHTML=html;
  const more=$('#loadMore');
  more.hidden=shown>=list.length;
  more.innerHTML='Показать ещё <span class="code">'+Math.min(shown,list.length)+' / '+list.length+'</span>'+icon('plus');
}
function close(){
  if(!drawer.open)return;
  $('#panel video')?.pause();
  drawer.close();
  panel.replaceChildren();
  refreshMotion();
}
drawer.addEventListener('cancel',e=>{ e.preventDefault(); close(); });
drawer.addEventListener('click',e=>{
  if(e.target===drawer && e.clientX<drawer.getBoundingClientRect().left)close();
});
function go(target,cat){
  close();
  if(cat){category=cat;shown=8;grid();}
  requestAnimationFrame(()=>$('#'+target).scrollIntoView());
}
function openPage(page,title,content,back='',focus='[data-act="close"]'){
  $('#panel video')?.pause();
  feed.pause();
  drawer.dataset.page=page;
  panel.innerHTML=`<div class="drawer-top">${back?control(back,'Назад','left'):''}<h2 id="dialogTitle">${title}</h2>${control('close','Закрыть','close')}</div>${content}`;
  if(!drawer.open)drawer.showModal();
  drawer.scrollTop=0;
  panel.querySelector(focus)?.focus({preventScroll:true});
}
function side(page,title,content,back='',focus){
  openPage(page,title,`<div class="inner">${content}</div>`,back,focus);
}
const archiveData={
  look:{name:'Santa Muerte',copy:'Мы начали с мексиканских ex-voto — рисунков, которыми люди благодарят за помощь. Нас заинтересовало, как рядом живут образы Девы Марии Гваделупской и Санта Муэрте. Эту встречу мы перенесли в уличную съёмку.'},
  witch:{name:'Sweet Witches',copy:'Весной 2023 года мы выпустили первую женскую коллекцию. Красили вещи вручную в несколько слоёв, рисовали на рабочих листах. Отпечатки поцелуев, которые оставили девушки из команды, перешли с бумаги на одежду.'},
  summer:{name:'Summer ’25',copy:'В летней съёмке мы поставили рядом пары кадров. Попробуй проследить, как меняется силуэт, когда человек поворачивается или садится.'},
  salina:{name:'Santa Marina Salina',copy:'Вышли на набережную в свободных рубашках и шортах из денима. Для белой футболки нарисовали рыбака с огромной рыбой на плече. На съёмку вместо улова взяли моток каната.'},
  spring:{name:'Spring Summer ’23',copy:'Собрали весеннюю съёмку на одном листе. В первом ряду — длинные куртки и шорты, чуть ниже — принты на спинах футболок. А открываем серию кадром со съёмочной площадки.'},
  athletic:{name:'Athletic Club ’22',copy:'В архиве оставили и то, что попало в кадр до выхода моделей. Серию открывает фасад здания, снятый снизу. Спортивную графику Athletic Club можно рассмотреть на футболках, лонгсливе и свитшоте.'}
};
const covers={look:'santa.webp',summer:'cinema-mobile.webp',salina:'salina.webp',witch:'witches.webp',spring:'spring.webp',athletic:'athletic-0.webp'};
const lineThumb={cinema:'bullet1.webp',loudline:'p111-1.webp',workers:'p116-1.webp',misty:'p98-1.webp',sports:'p39-1.webp',boxing:'p31-0.webp',resistance:'resist1.webp',puffy:'p65-1.webp',freedom:'p67-1.webp'};
const viewer=$('#viewer'),lightbox=$('.lightbox');
let openedBook='',frames=[],frameIndex=0;
const fitsMobile=matchMedia('(max-width:680px)');
const bookOrder=Object.keys(covers);
function collections(){
  const books=bookOrder.map((key,i)=>`<button data-act="${key}" class="book-cover">
      <span class="jacket"><img src="${asset(covers[key])}" decoding="async" loading="lazy" alt=""></span>
      <span class="row"><span class="code">${pad(i+1)}</span>${archiveData[key].name}${icon('right')}</span>
    </button>`).join('');
  const series=Object.entries(lineThumb).map(([key,file])=>`<button class="series-row" data-cat="${key}">
      <img src="${asset(file)}" alt="" decoding="async" loading="lazy">
      <span>${lines[key]}</span><span class="code">${pad(countItems(key))}</span>${icon('right')}
    </button>`).join('');
  openPage('collections','Коллекции',`<div class="archive-index">
    <div class="archive-heading"><h3>Съёмки <sup>${pad(bookOrder.length)}</sup></h3><button data-act="categories" class="under">Все вещи ${icon('right')}</button></div>
    <div class="book-grid">${books}</div>
    <div class="archive-heading"><h3>Серии <sup>${pad(Object.keys(lineThumb).length)}</sup></h3></div>
    <div class="series-grid">${series}</div></div>`);
}
function lookbook(key){
  openedBook=key;
  const it=archiveData[key],num=bookOrder.indexOf(key),next=bookOrder[(num+1)%bookOrder.length];
  frames=(fitsMobile.matches&&shoots[key+'Mobile'])||shoots[key];
  const count=countItems(key);
  const button=count?`<button class="btn" data-cat="${key}">Вещи коллекции · ${pad(count)} ${icon('right')}</button>`:btn('catalog','В каталог');
  const photo=(file,i)=>{
    const [w,h]=dimensions[file];
    return `<button class="page-photo${h>w*1.72?' full-sheet':''}" data-act="openFrame" data-n="${i}" aria-label="Увеличить фото ${i+1} из ${frames.length}">
      <img width="${w}" height="${h}" ${i?'loading="lazy"':''} decoding="async" src="${asset(file)}" alt="${it.name}, кадр ${i+1}">
      <span aria-hidden="true">${icon('plus')}</span></button>`;
  };
  openPage('album',it.name,`<article class="album" data-book="${key}">
    <div class="album-intro">${photo(frames[0],0)}
    <div class="story-note"><p class="code">ODC &nbsp; / &nbsp; Съёмка ${pad(num+1)}</p><h3>${it.name}</h3>
    <p>${it.copy}</p>${button}</div></div>
    <div class="album-grid">${frames.slice(1).map((file,i)=>photo(file,i+1)).join('')}</div>
    <div class="continue-book"><button class="under" data-act="collections">Все коллекции ${icon('right')}</button>
    <button data-act="${next}"><span class="code">Следующая съёмка</span>${archiveData[next].name} ${icon('right')}</button></div>
    </article>`,'collections');
}
function changeFrame(delta){
  frameIndex=(frameIndex+delta+frames.length)%frames.length;
  const file=frames[frameIndex],[w,h]=dimensions[file];
  $('#frameIndex').textContent=pad(frameIndex+1)+' / '+pad(frames.length);
  $('#frameName').textContent=archiveData[openedBook].name;
  lightbox.innerHTML=`<img class="${h>w*1.72?'sheet-view':''}" width="${w}" height="${h}" src="${asset(file)}" alt="${archiveData[openedBook].name}, фото ${frameIndex+1}">`;
  lightbox.scrollTop=0;
}
function openFrame(i){
  frameIndex=i;
  changeFrame(0);
  viewer.showModal();
}
swipe(lightbox,changeFrame);
viewer.addEventListener('close',()=>lightbox.replaceChildren());

function empty(title,body){
  return `<div class="empty"><strong>${title}</strong><p>${body}</p>${btn('catalog','В каталог')}</div>`;
}
function results(items,none){
  return items.length?items.map(p=>`<button class="line" data-act="product" data-id="${p.id}">
    <span class="mini">${picture(p,0,'',true)}</span><span class="line-text"><strong>${p.name}</strong>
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
  shot=(n+product.files.length)%product.files.length;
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
      <div class="row size-title" ${p.category==='gift'||p.sizes[0]==='One size'?'hidden':''}>Размер <button data-act="guide" aria-expanded="false">Как выбрать</button></div>
      <p id="guide" hidden>Разложи похожую вещь на ровной поверхности. Измерь ширину от подмышки до подмышки и длину от плеча до низа. Возьми эти мерки с собой в шоурум, поможем подобрать размер.</p>
      <fieldset class="sizes" aria-label="Размер" ${p.category==='gift'?'hidden':''}>${p.sizes.map(s=>`<button data-act="size" aria-pressed="${size===s}">${s}</button>`).join('')}</fieldset>
      <div class="message" aria-live="polite" hidden></div>${btn('add','В корзину','bag')}
      <p>${p.detail}</p>${p.fabric?`<details><summary>Материалы</summary><p>${p.fabric}</p></details>`:''}
      ${p.series?`<button class="under related" data-cat="${p.series}">Вся серия ${p.line} ${icon('right')}</button>`:''}
      <details><summary>Доставка и самовывоз</summary><p>Примерить и забрать вещь можно у нас в московском шоуруме. В демо доставка отключена.</p><p><button class="under" data-act="room">Как добраться ${icon('right')}</button></p></details>
      <div class="subnote">Демо. Цена и размеры могут отличаться от каталога ODC.</div>
    </div></div>`,from==='search'?'backSearch':from);
  showShot(0);
  if(p.files.length>1)swipe($('.photo'),dir=>showShot(shot+dir));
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
    ${btn('cart','Вернуться в корзину','left')}`,'cart');
}
function help(){
  side('help','Покупателям',`<p>Это независимый дизайн-концепт магазина ODC.</p>
    <details open><summary>Как собрать заказ?</summary><p>Выбери вещь и размер, добавь в корзину. В корзине можно изменить количество и посмотреть итоговую сумму. Наличие и цены указаны для примера.</p></details>
    <details><summary>Где примерить?</summary><p>Ждём тебя ежедневно с 13:00 до 21:00. Мы в Москве, на Малой Семёновской, д. 5, стр. 10.</p><p><button class="under" data-act="room">Показать шоурум ${icon('right')}</button></p></details>
    <details><summary>Доставка и оплата</summary><p>В этом демо мы не принимаем оплату и не отправляем заказы.</p></details>
    <details><summary>О прототипе</summary><p>Взяли фотографии, видео и логотип из материалов ODC. Корпус телевизора создали с помощью ИИ. Корзина и избранное сохраняются в твоём браузере.</p></details>`);
}

document.addEventListener('click',e=>{
  const b=e.target.closest('button,a');
  if(!b)return;
  const {act,channel:n,cat,id,i}=b.dataset;
  if(b.hasAttribute('data-reset')){category='all';shown=8;grid();}
  if(b.matches('a[href^="#"]')&&drawer.open)close();
  if(n!==undefined)return channel(Number(n));
  if(cat){
    if(drawer.open)return go('catalog',cat);
    category=cat;shown=8;return grid();
  }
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
      <button data-act="air">ODC TV</button><button data-act="search">Поиск</button><a href="#about">О нас</a>
      <button data-act="room">Шоурум</button><button data-act="help">Покупателям</button>
      </nav>`);
    case 'collections':return collections();
    case 'categories':return categoriesPanel();
    case 'moreItems':return grid(true);
    case 'look':case 'witch':case 'summer':case 'salina':case 'spring':case 'athletic':return lookbook(act);
    case 'openFrame':return openFrame(Number(b.dataset.n));
    case 'exitViewer':return viewer.close();
    case 'previousFrame':return changeFrame(-1);
    case 'nextFrame':return changeFrame(1);
    case 'air':close();return startTV();
    case 'tuner':return tuneTV((tvChannel+1)%3);
    case 'watch':return tvChannel?lookbook(tvChannel===1?'look':'witch'):playFilm();
    case 'film':return playFilm();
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
canHover.addEventListener('change',()=>grid());
grid();
update();

function playFilm(){
      openPage('film','Фильм ODC',`<video controls playsinline autoplay muted preload="auto" poster="${asset('studio.webp')}" src="${asset('odc.mp4')}"></video>`);
      $('#panel video').onerror=()=>side('film','Фильм ODC',`<p>Видео недоступно в этом браузере.</p>${btn('collections','Наши коллекции')}`);
      $('#panel video').play().catch(()=>{});
}

const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width: 820px), (pointer: coarse)');
const transmission=$('.transmission'),pinned=$('.pinned'),tv=$('#broadcast'),feed=$('.feed');
const screen=$('.glass'),noise=screen.querySelector('canvas'),ctx=noise.getContext('2d',{alpha:false});
const origin=$('.origin'), lab=$('.press'), handle=lab.querySelector('input'), strip=$('.negative'), room=$('#room');
const station=$('.station'), dial=$('.tuner'), mark=$('.osd b');
const episodes=[
  ['Внутри ODC','Мы сняли короткий фильм о людях и вещах ODC. Листай дальше или переключай каналы ручкой на телевизоре.','Смотреть фильм'],
  ['Santa Muerte','Мы перенесли образы мексиканского народного искусства на московские улицы. Нажми на экран, чтобы рассмотреть принты вблизи.','Открыть съёмку'],
  ['Sweet Witches','Мы красили вещи слой за слоем. А часть рисунков для первой женской коллекции нашли в собственных рабочих записях.','Листать лукбук']
];
const feeds=all('.glass .feed'),takes=$('.takes'),takeButtons=all('.takes button');
// После появления ТВ до первой фотографии остаётся один короткий шаг прокрутки.
const filmCue=.25, filmHoldPx=88;
let filmStop=filmCue+.06;
// Для каждого снимка заданы начальный и конечный планы [масштаб, x%, y%].
const camera=[
  [[1.04,0,0],[1.15,-3,2]],
  [[1.16,7,0],[1.16,-7,0]],
  [[1.025,0,0],[1.09,-2,-2]],
  [[1.06,1,-1],[1.17,-3,3]],
  [[1.08,0,3],[1.08,0,-3]],
  [[1,0,0],[1,0,0]]
];
let tvChannel=0, currentFeed=0,staticFrame=0,pending=0, lastInk=-1, manualInk=false;
let visibleTV=false,switchedAt=performance.now(),latestAuto=-1;
const clamp=n=>Math.min(1,Math.max(0,n));
const step=(lo,hi,n)=>clamp((n-lo)/(hi-lo));
const ease=n=>n*n*(3-2*n);
const onScreen=(rect,y,h)=>rect.bottom>=y-30&&rect.top<y+h+30;
let buffer;
function signalNoise(){
  if(reduce.matches||!ctx||!visibleTV||drawer.open)return;
  cancelAnimationFrame(staticFrame);
  const small=compact.matches;
  if(!buffer||noise.width!==(small?104:250)){
    noise.width=small?104:250;
    noise.height=small?68:164;
    buffer=ctx.createImageData(noise.width,noise.height);
  }
  const bits=new Uint32Array(buffer.data.buffer),t0=performance.now();
  let last=-Infinity;
  function draw(t){
    const p=clamp((t-t0)/(small?215:300));
    if(p>=1||!visibleTV||drawer.open||reduce.matches){noise.style.opacity='0';return;}
    if(t-last>=(small?48:30)){
      for(let i=0;i<bits.length;i++)bits[i]=0xff000000|((Math.random()*240)|0)*0x10101;
      ctx.putImageData(buffer,0,0);
      noise.style.opacity=String((1-p)*.86);
      last=t;
    }
    staticFrame=requestAnimationFrame(draw);
  }
  staticFrame=requestAnimationFrame(draw);
}
function activeVideo(){
  if(!visibleTV||drawer.open||reduce.matches||document.hidden||tvChannel!==0){if(!feed.paused)feed.pause();return;}
  if(!feed.hasAttribute('src')){
    feed.muted=true;
    feed.src=asset('odc.mp4');
  }
  if(feed.paused&&!feed.error)feed.play().catch(()=>{});
}
// Колесо и ручной выбор используют одну и ту же позицию на странице.
function showTransmission(p){
  const cursor=clamp((p-filmStop)/(1-filmStop))*(feeds.length-1);
  const frame=p<filmStop?0:Math.min(feeds.length-1,1+Math.floor(cursor));
  const index=Math.ceil(frame/takeButtons.length);
  const next=feeds[frame];
  if(frame && (frame!==currentFeed||p!==lastProgress)){
    const [start,end]=camera[frame-1];
    const progress=clamp(cursor-(frame-1));
    const [zoom,x,y]=start.map((a,i)=>a+(end[i]-a)*progress);
    next.style.transform=reduce.matches?'none':`translate3d(${x.toFixed(2)}%,${y.toFixed(2)}%,0) scale(${zoom.toFixed(4)})`;
    if(frame===feeds.length-1)next.style.setProperty('--cut',reduce.matches?'0.5':progress.toFixed(3));
  }
  lastProgress=p;
  if(currentFeed===frame)return;
  const backwards=frame<currentFeed;
  const old=feeds[currentFeed];
  old.getAnimations().forEach(a=>a.cancel());
  old.classList.remove('on');
  next.classList.add('on');
  currentFeed=frame;
  takes.hidden=!frame;
  const take=(frame-1)%takeButtons.length;
  const [title,copy,button]=episodes[index];
  takeButtons.forEach((b,i)=>b.setAttribute('aria-pressed',i===take));
  const caption=next.dataset.caption || next.firstElementChild?.alt;
  screen.setAttribute('aria-label',button+' — '+title+(frame?', кадр '+(take+1)+'. '+caption:''));
  if(index===tvChannel){
    // Короткое смещение развёртки внутри одного канала, без повторного включения ТВ.
    if(!reduce.matches){
      next.animate([{translate:backwards?'0 -1.4%':'0 1.4%'},{translate:'0 0'}],{duration:165,easing:'ease-out'});
      $('.scan').animate([{opacity:.25},{opacity:1}],{duration:155});
    }
    return;
  }
  tvChannel=index;
  switchedAt=performance.now();
  $('.episode h2').textContent=title;
  $('.episode p').textContent=copy;
  $('.station .under').innerHTML=button+icon(index?'right':'play');
  all('[data-frequency]').forEach((el,i)=>el.setAttribute('aria-pressed',i===index));
  mark.textContent='CH '+pad(index+1);
  dial.style.transform=`rotate(${(index-1)*60}deg)`;
  activeVideo();
  signalNoise();
  if(!reduce.matches){
    $('.episode').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
    next.animate([{scale:'1.2 .08'},{scale:'1 1.12',offset:.28},{scale:'1 1'}],{duration:255});
  }
}
function tuneTV(index,take=0){
  const takeLength=(1-filmStop)/(feeds.length-1);
  const target=index?filmStop+((index-1)*takeButtons.length+take+.42)*takeLength:filmCue;
  if(!reduce.matches){
    const span=transmission.offsetHeight-pinned.offsetHeight;
    window.scrollTo({top:transmission.offsetTop+span*target,behavior:'instant'});
  }
  showTransmission(target);
}
function startTV(){
  const span=transmission.offsetHeight-pinned.offsetHeight;
  window.scrollTo({top:reduce.matches?tv.getBoundingClientRect().top+scrollY-70:transmission.offsetTop+filmCue*span,behavior:reduce.matches?'instant':'smooth'});
  if(reduce.matches)showTransmission(filmCue);
}
function pressInk(value){
  if(value===lastInk)return;
  lastInk=value;
  lab.style.setProperty('--inked',value+'%');
  lab.querySelector('output').textContent=value+'%';
  handle.value=value;
  handle.setAttribute('aria-valuetext',value+'% цвета');
}
handle.addEventListener('input',()=>{manualInk=true;pressInk(+handle.value);});
const blade=lab.querySelector('.blade');
function dragPrint(e){
  if(!blade.hasPointerCapture(e.pointerId))return;
  const r=lab.getBoundingClientRect();
  manualInk=true;
  pressInk(Math.round(clamp((e.clientY-r.top-22)/(r.height-44))*100));
}
blade.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  blade.setPointerCapture(e.pointerId);
  dragPrint(e);
});
blade.addEventListener('pointermove',dragPrint);
all('[data-frequency]').forEach(btn=>btn.addEventListener('click',()=>tuneTV(+btn.dataset.frequency)));
takeButtons.forEach((btn,i)=>btn.addEventListener('click',()=>tuneTV(tvChannel,i)));
swipe(screen,dir=>tuneTV((tvChannel+dir+3)%3));
screen.setAttribute('aria-label','Смотреть фильм — Внутри ODC');
const timeMsk=new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',hour:'2-digit',minute:'2-digit',second:'2-digit'});
function timecodes(){
  if(document.hidden)return;
  if(!hero.inert)$('#msk').textContent=timeMsk.format(new Date());
  if(!visibleTV)return;
  const seconds=tvChannel===0&&feed.currentTime?Math.floor(feed.currentTime):Math.floor((performance.now()-switchedAt)/1000);
  $('.osd time').textContent='00:'+pad(Math.floor(seconds/60)%60)+':'+pad(seconds%60);
}
timecodes();
setInterval(timecodes,1000);
const siteHeader=$('#header'),sig=$('.tvsig'),scale=$('.scale'),contact=$('.contact');
let layout=null,lastProgress=-1;
function writeVar(el,key,value){
  const prop='--'+key;
  if(el.style.getPropertyValue(prop)!==String(value))el.style.setProperty(prop,value);
}
// Позиции блоков в документе меняются при перевёрстке, а не при каждом свайпе.
function measureMotion(y){
  function box(el){
    const r=el.getBoundingClientRect();
    return {top:r.top+y,bottom:r.bottom+y,height:r.height};
  }
  const bounds=box(transmission);
  return {
    bounds,span:Math.max(1,bounds.height-pinned.offsetHeight),
    tvBox:box(tv),rect:box(origin),bench:box(lab),film:box(strip),venue:box(room),
    travel:Math.max(0,contact.scrollWidth-strip.clientWidth),
    scrollHeight:document.documentElement.scrollHeight
  };
}
function renderMotion(){
  pending=0;
  const y=window.scrollY,h=window.innerHeight,reduced=reduce.matches;
  if(!layout)layout=measureMotion(y);
  const {bounds,span,tvBox,rect,bench,film,venue,travel,scrollHeight}=layout;
  const p=clamp((y-bounds.top)/span);
  const intro=p/filmCue;
  const wasVisible=visibleTV;
  visibleTV=reduced?onScreen(tvBox,y,h):bounds.bottom>y&&intro>.4;
  if(visibleTV!==wasVisible)tv.classList.toggle('on-air',visibleTV);
  siteHeader.classList.toggle('scrolled',y>35);
  if(reduced){
    tv.inert=false;
    hero.inert=false;
    if(!manualInk)pressInk(60);
    activeVideo();
    return;
  }
  filmStop=filmCue+filmHoldPx/Math.max(600,span);
  writeVar(siteHeader,'progress',clamp(y/Math.max(1,scrollHeight-h)).toFixed(4));
  if(intro!==latestAuto){
    if(intro<=1||latestAuto<1){
      writeVar(pinned,'zoom',ease(step(.024,.966,intro)).toFixed(4));
      writeVar(pinned,'intro',(1-ease(step(.07,.85,intro))).toFixed(4));
      writeVar(pinned,'tune',ease(step(.36,.83,intro)).toFixed(4));
      writeVar(pinned,'words',ease(step(.66,1,intro)).toFixed(4));
      hero.classList.toggle('out-of-frame',intro>=.85);
      const passed=intro>.65;
      if(hero.inert!==passed)hero.inert=passed;
      if(tv.inert===passed)tv.inert=!passed;
    }
    writeVar(sig,'track',p.toFixed(4));
    writeVar(scale,'track',p.toFixed(4));
    if(latestAuto>=0&&intro>.55&&latestAuto<=.55&&visibleTV)signalNoise();
    latestAuto=intro;
  }
  if(visibleTV||p===0)showTransmission(p);
  if(visibleTV!==wasVisible)activeVideo();
  if(onScreen(rect,y,h)){
    const n=step(0,1,(y+h-rect.top)/(h+rect.height));
    writeVar(origin,'entry',ease(step(.03,.46,n)).toFixed(4));
    writeVar(origin,'run',n.toFixed(4));
  }
  if(!onScreen(bench,y,h))manualInk=false;
  else if(!manualInk)pressInk(Math.round(100*ease(step(.16,.76,(y+h-bench.top)/(h+bench.height)))));
  if(onScreen(film,y,h)){
    const n=step(.02,.99,(y+h-film.top)/(film.height+h));
    writeVar(contact,'travel',(-n*travel).toFixed(1)+'px');
  }
  if(onScreen(venue,y,h))writeVar(room,'visit',ease(step(.02,.63,(y+h-venue.top)/(h+venue.height))).toFixed(4));
}
function refreshMotion(){
  if(!pending)pending=requestAnimationFrame(renderMotion);
}
function invalidateLayout(){
  layout=null;
  refreshMotion();
}
window.addEventListener('scroll',refreshMotion,{passive:true});
window.addEventListener('resize',invalidateLayout,{passive:true});
window.addEventListener('pageshow',invalidateLayout);
document.addEventListener('visibilitychange',activeVideo);
drawer.addEventListener('close',activeVideo);
reduce.addEventListener('change',()=>{
  latestAuto=lastProgress=-1;
  pinned.style.removeProperty('--zoom');
  pinned.style.removeProperty('--intro');
  pinned.style.removeProperty('--tune');
  pinned.style.removeProperty('--words');
  hero.classList.remove('out-of-frame');
  invalidateLayout();
  activeVideo();
});
if('ResizeObserver' in window){
  const sizes=new ResizeObserver(invalidateLayout);
  for(const node of [document.body,transmission,pinned,origin,lab,strip,contact,room,$('#grid')])sizes.observe(node);
}

if('IntersectionObserver' in window){
  const reveal=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(entry.isIntersecting){
        entry.target.classList.add('arrived');
        reveal.unobserve(entry.target);
      }
    }
  },{threshold:.08});
  for(const node of all('.bio,.lab .prose,.visit,.product')){
    node.classList.add('await');
    reveal.observe(node);
  }
}
if(canHover.matches){
  hero.addEventListener('pointermove',e=>{
    if(reduce.matches||scrollY>35)return;
    writeVar(hero,'px',(e.clientX/innerWidth-.5)*-13+'px');
    writeVar(hero,'py',(e.clientY/innerHeight-.5)*-8+'px');
  });
}
refreshMotion();
