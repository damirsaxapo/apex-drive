const models = {
  sport: {name:'Chevrolet Corvette C7', rate:18000, deposit:70000, km:200, description:'Низкая посадка, длинный капот и открытая дорога. Для поездки, в которой главное — сам путь.'},
  touring: {name:'BMW M4', rate:16000, deposit:55000, km:250, description:'Двухдверное купе для вечернего маршрута за пределами центра и поездки вдвоём на выходные.'},
  suv: {name:'Range Rover Sport', rate:21000, deposit:80000, km:300, description:'Высокая посадка и просторный салон. Для длинного уикенда с компанией и полным багажником.'}
};
const routes = {
  short:{city:'Звенигород',label:'План на день',description:'Утром по Новой Риге, днём прогулка вдоль Москвы-реки. На обратном пути оставьте время на ужин за городом.',car:'touring',days:1,point:'140 79',path:'M455 204 422 182 391 184 364 151 309 140 289 111 248 114 218 91 166 100 140 79'},
  long:{city:'Суздаль',label:'План на два дня',description:'Спокойный выезд из Москвы, остановка во Владимире и вечер в Суздале. На второй день — прогулка у Каменки и обратная дорога.',car:'suv',days:2,point:'499 64',path:'M455 204 433 185 436 162 457 142 462 114 485 95 499 64'}
};

const $ = selector => document.querySelector(selector);
const money = value => value.toLocaleString('ru-RU') + ' ₽';
const distance = value => value.toLocaleString('ru-RU') + ' км';
const displayDate = value => new Date(value + 'T12:00:00').toLocaleDateString('ru-RU');
const pad = number => String(number).padStart(2,'0');
function localDate(date) {
  return [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
}
function afterDate(value, days) {
  const date = new Date(value + 'T12:00:00');
  date.setDate(date.getDate()+days);
  return localDate(date);
}

const extras = {
  delivery:{label:'Подача по Москве',price:3000},
  driver:{label:'Второй водитель',price:1500}
};
const tiers = [
  {min:1, label:'1–2 суток', multiplier:1},
  {min:3, label:'3–6 суток', multiplier:0.90},
  {min:7, label:'От недели', multiplier:0.85}
];

const modelPages = {sport:'corvette-c7.html',touring:'bmw-m4.html',suv:'range-rover-sport.html'};
const page = document.body.dataset.page;
const today = localDate(new Date());
const initialDate = afterDate(today,1);
const storageKey = 'apex-drive.trip.v3';
const trip = {start:initialDate, end:afterDate(initialDate,2), model:'sport', route:null, extras:[]};
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value + 'T12:00:00');
  return Number.isFinite(parsed.valueOf()) && localDate(parsed) === value;
}
function readSavedTrip() {
  try {
    const saved=JSON.parse(sessionStorage.getItem(storageKey));
    if (!saved) return;
    if (validDate(saved.start) && saved.start>=today && validDate(saved.end) && saved.end>saved.start) {
      trip.start=saved.start;
      trip.end=saved.end;
    }
    if (Object.hasOwn(models,saved.model)) trip.model=saved.model;
    trip.route=Object.hasOwn(routes,saved.route) ? saved.route : null;
    trip.extras=Array.isArray(saved.extras) ? Object.keys(extras).filter(key=>saved.extras.includes(key)) : [];
  } catch {}
}
function saveTrip() {
  try {sessionStorage.setItem(storageKey,JSON.stringify(trip));} catch {}
}
function setDuration(days) {
  if (!validDate(trip.start) || trip.start<today) trip.start=initialDate;
  trip.end=afterDate(trip.start,days);
}
function acceptLink() {
  if (page!=='plan') return;
  const query=new URLSearchParams(location.search);
  if (query.has('tour')) {
    const key=query.get('tour');
    const route=routes[key];
    if (Object.hasOwn(routes,key)) {
      if (trip.route!==key) setDuration(route.days);
      trip.route=key;
      trip.model=route.car;
    } else if (key==='none') trip.route=null;
  }
  if (Object.hasOwn(models,query.get('car'))) trip.model=query.get('car');
  if (validDate(query.get('from')) && validDate(query.get('to'))) {
    trip.start=query.get('from');
    trip.end=query.get('to');
  }
  if (query.has('extras')) trip.extras=Object.keys(extras).filter(key=>query.get('extras').split(',').includes(key));
}
function tripDays() {
  if (!validDate(trip.start) || !validDate(trip.end) || trip.start<today || trip.end<=trip.start) return 0;
  return Math.round((Date.parse(trip.end)-Date.parse(trip.start))/86400000);
}
function tariff(days) {return tiers.findLast(tier=>days>=tier.min) || tiers[0];}
function quote(key,days,withExtras=true) {
  const model=models[key];
  const rate=Math.round(model.rate * tariff(days).multiplier);
  const selected=withExtras ? trip.extras.map(id=>extras[id]) : [];
  const extrasCost=selected.reduce((sum,item)=>sum+item.price,0);
  return {rate, rent:days*rate, extrasCost, total:days*rate+extrasCost, deposit:model.deposit, km:days*model.km, selected};
}
const dateFields=[...document.querySelectorAll('[data-date]')];
const extraFields=[...document.querySelectorAll('.extras input')];
function syncDates() {
  for(const field of dateFields) {
    field.min=field.dataset.date==='end' && validDate(trip.start) ? afterDate(trip.start,1) : today;
    const value=trip[field.dataset.date];
    if(field.value!==value) field.value=value;
  }
}
const cards=[...document.querySelectorAll('.car')];
const comparisons=new Map();
function initFleet() {
  const filters=[...document.querySelectorAll('[data-filter]')];
  for(const button of filters) button.addEventListener('click',()=>{
    filters.forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
    cards.forEach(card=>{card.hidden=button.dataset.filter!=='all' && card.dataset.kind!==button.dataset.filter;});
  });
  const headers=['За поездку','За сутки','Залог','Пробег включён'];
  for(const [key,model] of Object.entries(models)) {
    const row=document.createElement('tr');
    const title=document.createElement('th');
    title.scope='row';
    const link=document.createElement('a');
    link.href=modelPages[key];
    link.textContent=model.name;
    title.append(link);
    row.append(title);
    const cells=headers.map(label=>{
      const cell=document.createElement('td');
      cell.dataset.label=label;
      row.append(cell);
      return cell;
    });
    $('.fleet-table tbody').append(row);
    comparisons.set(key,cells);
  }
  $('#clear-route').addEventListener('click',()=>{trip.route=null;render();});
}
function renderFleet(days) {
  const period=days ? displayDate(trip.start)+' — '+displayDate(trip.end)+' · '+days+' сут.' : 'Проверьте даты получения и возврата.';
  $('#planner-status').textContent=days ? 'Цены за весь срок · '+period : period;
  $('#compare-period').textContent=period+(days && trip.extras.length ? ' · Услуги учтены' : '');
  $('.active-route').hidden=!trip.route;
  $('#active-route').textContent=trip.route ? 'Москва — '+routes[trip.route].city : '';
  document.querySelectorAll('[data-days]').forEach(button=>button.setAttribute('aria-pressed',String(days===Number(button.dataset.days))));
  for(const card of cards) {
    const key=card.dataset.kind;
    const price=quote(key,days);
    card.querySelector('.card-total').textContent=days ? money(price.total) : '—';
    card.querySelector('.card-rate').textContent=days ? money(price.rate)+' / сутки' : 'Уточните даты';
    card.querySelector('.card-terms').textContent='Залог '+money(price.deposit)+' · '+distance(models[key].km)+'/сутки';
    const values=[days ? money(price.total) : '—',days ? money(price.rate) : '—',money(price.deposit),days ? distance(price.km) : '—'];
    comparisons.get(key).forEach((cell,i)=>{cell.textContent=values[i];});
  }
}
function fullPlanURL() {
  const url=new URL('plan.html',location.href);
  url.search=new URLSearchParams({car:trip.model,from:trip.start,to:trip.end,tour:trip.route || 'none',extras:trip.extras.join(',')});
  return url;
}
async function copyPlan() {
  const url=String(fullPlanURL());
  try {
    await navigator.clipboard.writeText(url);
    $('#share-status').textContent='Ссылка скопирована.';
  } catch {
    const field=$('#share-url');
    field.hidden=false;
    field.value=url;
    field.focus();
    field.select();
    $('#share-status').textContent='Скопируйте выделенную ссылку.';
  }
}
function initPlan() {
  $('#trip-model').addEventListener('change',event=>{trip.model=event.target.value;render();});
  extraFields.forEach(field=>field.addEventListener('change',()=>{
    trip.extras=extraFields.filter(input=>input.checked).map(input=>input.value);
    render();
  }));
  $('#clear-trip-route').addEventListener('click',()=>{trip.route=null;render();});
  $('#copy-plan').addEventListener('click',copyPlan);
  $('#trip').addEventListener('submit',downloadPlan);
  for (const tier of tiers) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=tier.label;
    button.append(document.createElement('strong'));
    button.addEventListener('click',()=>{setDuration(tier.min);render();});
    $('#tier-buttons').append(button);
  }
}
function renderPlan(days) {
  const model=models[trip.model];
  const price=quote(trip.model,days);
  $('#trip-model').value=trip.model;
  $('#modal-model').textContent=model.name;
  $('#modal-description').textContent=model.description;
  $('#details-link').href=modelPages[trip.model];
  const img=$('#modal-photo');
  img.src='assets/'+trip.model+'.webp';
  img.alt=model.name;
  $('#trip-itinerary').hidden=!trip.route;
  $('#clear-trip-route').hidden=!trip.route;
  $('#trip-itinerary').textContent=trip.route ? 'Москва — '+routes[trip.route].city : '';
  extraFields.forEach(input=>{input.checked=trip.extras.includes(input.value);});
  document.querySelectorAll('#tier-buttons button').forEach((button,i)=>{
    button.querySelector('strong').textContent=money(Math.round(model.rate*tiers[i].multiplier));
    button.setAttribute('aria-pressed',String(days>0 && tariff(days)===tiers[i]));
  });
  $('#breakdown').textContent=days ? days+' сут. × '+money(price.rate) : 'Проверьте даты поездки.';
  $('#subtotal').textContent=days ? money(price.rent) : '—';
  $('#extras-cost').textContent=money(price.extrasCost);
  $('#mileage').textContent=days ? distance(price.km) : '—';
  $('#deposit').textContent=money(price.deposit);
  $('#total').value=days ? money(price.total) : '—';
  $('#trip button[type=submit]').disabled=!days;
  $('#copy-plan').disabled=!days;
  $('#share-url').hidden=true;
  $('#share-status').textContent='';
  if (days) {
    const url=fullPlanURL();
    if (url.href!==location.href) history.replaceState(null,'',url);
  }
}
function render() {
  syncDates();
  if(page==='fleet') renderFleet(tripDays());
  if(page==='plan') renderPlan(tripDays());
  saveTrip();
}
function renderRoute(key) {
  const route=routes[key];
  document.querySelectorAll('[data-route]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.route===key)));
  $('#track').setAttribute('d',route.path);
  $('#destination').setAttribute('transform','translate('+route.point+')');
  $('#dest-label').textContent=route.city;
  $('#route-title').textContent='Москва — '+route.city;
  $('#route-sub').textContent=route.label;
  $('#route-desc').textContent=route.description;
  $('#route-offer').textContent=models[route.car].name+' · '+money(quote(route.car,route.days,false).rent)+' за '+route.days+' сут. аренды';
  $('#route-car').href='plan.html?tour='+key;
}
function downloadPlan(event) {
  event.preventDefault();
  const days = tripDays();
  if (!days) return;
  const price = quote(trip.model,days);
  const lines = ['APEX DRIVE CLUB — план поездки',models[trip.model].name];
  if (trip.route) lines.push('Маршрут: Москва — '+routes[trip.route].city);
  lines.push('Получение: '+displayDate(trip.start),'Возврат: '+displayDate(trip.end),
    'Аренда: '+days+' сут. × '+money(price.rate)+' = '+money(price.rent));
  for (const extra of price.selected) lines.push(extra.label+': '+money(extra.price));
  lines.push('Услуги за поездку: '+money(price.extrasCost),'Включённый пробег: '+distance(price.km),
    'Итого: '+money(price.total),'Возвратный залог отдельно: '+money(price.deposit),'',
    'Демонстрационный тариф. Бронирование не оформляется.');
  const href = URL.createObjectURL(new Blob(['\uFEFF',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = href;
  link.download = 'APEX — план поездки.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href),1000);
}

function init() {
  if (page==='index') {
    const redirects={'#fleet':'fleet.html','#routes':'routes.html','#terms':'terms.html','#compare-cars':'fleet.html#compare-cars'};
    if (Object.hasOwn(redirects,location.hash)) location.replace(redirects[location.hash]);
  }
  readSavedTrip();
  acceptLink();
  if(page==='fleet') initFleet();
  if(page==='plan') initPlan();
  if(page==='routes') {
    renderRoute(trip.route || 'short');
    document.querySelectorAll('[data-route]').forEach(button=>button.addEventListener('click',()=>renderRoute(button.dataset.route)));
  }
  dateFields.forEach(field=>field.addEventListener('input',()=>{
    const previousDays=tripDays() || 1;
    trip[field.dataset.date]=field.value;
    if (field.dataset.date==='start' && validDate(trip.start) && trip.start>=today && trip.end<=trip.start) setDuration(previousDays);
    render();
  }));
  document.querySelectorAll('[data-days]').forEach(button=>button.addEventListener('click',()=>{
    setDuration(Number(button.dataset.days));render();
  }));
  if(page==='plan' || page==='fleet') render();
  window.addEventListener('pageshow',event=>{
    if(event.persisted) {
      readSavedTrip();
      if(page==='plan' || page==='fleet') render();
    }
  });
  const nav=document.querySelector('.mobile-nav');
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && nav.open){nav.open=false;nav.querySelector('summary').focus();}
  });
  document.addEventListener('click',event=>{if(nav.open && !nav.contains(event.target))nav.open=false;});
}
init();
