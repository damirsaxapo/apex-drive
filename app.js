const models = {
  sport: {name:'Chevrolet Corvette C7', rate:18000, deposit:70000, km:200, description:'Низкая посадка, длинный капот и открытая дорога. Для поездки, в которой главное — сам путь.'},
  touring: {name:'BMW M4', rate:16000, deposit:55000, km:250, description:'Двухдверное купе для вечернего маршрута за пределами центра и поездки вдвоём на выходные.'},
  suv: {name:'Range Rover Sport', rate:21000, deposit:80000, km:300, description:'Высокая посадка и просторный салон. Для длинного уикенда с компанией и полным багажником.'}
};
const cards = [...document.querySelectorAll('.car')];
const filters = [...document.querySelectorAll('[data-filter]')];
filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(item => item.setAttribute('aria-pressed',String(item === button)));
  cards.forEach(card => { card.hidden = button.dataset.filter !== 'all' && card.dataset.kind !== button.dataset.filter; });
}));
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

const today = localDate(new Date());
const start = afterDate(today,1);
const trip = {start, end:afterDate(start,2), model:'sport', route:null};
const extras = {
  delivery:{label:'Подача по Москве',price:3000},
  driver:{label:'Второй водитель',price:1500}
};
const tiers = [
  {min:1, label:'1–2 суток', multiplier:1},
  {min:3, label:'3–6 суток', multiplier:0.90},
  {min:7, label:'От недели', multiplier:0.85}
];
const dateFields = [...document.querySelectorAll('[data-date]')];
const extraFields = [...document.querySelectorAll('.extras input')];
const dialog = $('#rental');
let previewRoute = 'short';
function tripDays() {
  if (!trip.start || !trip.end || trip.start < today || trip.end <= trip.start) return 0;
  return Math.round((Date.parse(trip.end) - Date.parse(trip.start))/86400000);
}
function tariff(days) {
  return tiers.findLast(tier => days >= tier.min) || tiers[0];
}
function quote(key, days, withExtras=true) {
  const model = models[key];
  const rate = Math.round(model.rate * tariff(days).multiplier);
  const selected = withExtras ? extraFields.filter(field => field.checked).map(field => extras[field.value]) : [];
  const extrasCost = selected.reduce((sum,extra) => sum+extra.price,0);
  return {rate, rent:days*rate, extrasCost, total:days*rate+extrasCost, deposit:model.deposit, km:days*model.km, selected};
}
const comparisonRows = new Map();
for (const [key, model] of Object.entries(models)) {
  const row = document.createElement('tr');
  const title = document.createElement('th');
  title.scope = 'row';
  title.textContent = model.name;
  row.append(title);
  const cells = ['За поездку','За сутки','Залог','Пробег включён'].map(label => {
    const cell = document.createElement('td');
    cell.dataset.label = label;
    row.append(cell);
    return cell;
  });
  $('.fleet-table tbody').append(row);
  comparisonRows.set(key,cells);
}
function syncDates() {
  for (const field of dateFields) {
    const isStart = field.dataset.date === 'start';
    field.min = isStart || !trip.start || trip.start < today ? today : afterDate(trip.start,1);
    const value = trip[field.dataset.date];
    if (field.value !== value) field.value = value;
  }
}
function renderFleet(days) {
  const period = days ? displayDate(trip.start)+' — '+displayDate(trip.end)+' · '+days+' сут.' : 'Укажите даты получения и возврата.';
  $('#planner-status').textContent = days ? 'Цены за весь срок · ' + period : period;
  $('#compare-period').textContent = days ? period + (extraFields.some(field=>field.checked) ? ' · Услуги учтены' : '') : period;
  $('.active-route').hidden = !trip.route;
  $('#active-route').textContent = trip.route ? 'Москва — '+routes[trip.route].city : '';
  document.querySelectorAll('.periods button').forEach(button => button.setAttribute('aria-pressed',String(days === Number(button.dataset.days))));
  for (const card of cards) {
    const key = card.dataset.kind;
    const price = quote(key,days);
    const included = days ? distance(price.km) : '—';
    card.querySelector('.card-total').textContent = days ? money(price.total) : '—';
    card.querySelector('.card-rate').textContent = days ? money(price.rate)+' / сутки' : 'Уточните даты';
    card.querySelector('.card-terms').textContent = 'Залог '+money(price.deposit)+' · '+distance(models[key].km)+'/сутки';
    const values = [days ? money(price.total) : '—',days ? money(price.rate) : '—',money(price.deposit),included];
    comparisonRows.get(key).forEach((cell,i) => {cell.textContent = values[i];});
  }
}
function renderTrip(days) {
  const model = models[trip.model];
  const price = quote(trip.model,days);
  $('#trip-model').value = trip.model;
  $('#modal-model').textContent = model.name;
  $('#modal-description').textContent = model.description;
  const photo = $('#modal-photo');
  const src = 'assets/'+trip.model+'.webp';
  if (photo.getAttribute('src') !== src) photo.src = src;
  photo.alt = model.name;
  $('#trip-itinerary').hidden = !trip.route;
  $('#trip-itinerary').textContent = trip.route ? 'Москва — '+routes[trip.route].city : '';
  for (const [i,button] of [...document.querySelectorAll('#tier-buttons button')].entries()) {
    button.querySelector('strong').textContent = money(Math.round(model.rate*tiers[i].multiplier));
    button.setAttribute('aria-pressed',String(days > 0 && tariff(days) === tiers[i]));
  }
  $('#breakdown').textContent = days ? days+' сут. × '+money(price.rate) : 'Проверьте даты поездки.';
  $('#subtotal').textContent = days ? money(price.rent) : '—';
  $('#extras-cost').textContent = money(price.extrasCost);
  $('#mileage').textContent = days ? distance(price.km) : '—';
  $('#deposit').textContent = money(price.deposit);
  $('#total').value = days ? money(price.total) : '—';
  $('#trip button[type=submit]').disabled = !days;
}
function render() {
  syncDates();
  const days = tripDays();
  renderFleet(days);
  renderTrip(days);
}
function setDuration(days) {
  if (!trip.start || trip.start < today) trip.start = afterDate(today,1);
  trip.end = afterDate(trip.start,days);
}
function renderRoute() {
  const route = routes[previewRoute];
  document.querySelectorAll('[data-route]').forEach(button => button.setAttribute('aria-pressed',String(button.dataset.route === previewRoute)));
  $('#track').setAttribute('d',route.path);
  $('#destination').setAttribute('transform','translate('+route.point+')');
  $('#dest-label').textContent = route.city;
  $('#route-title').textContent = 'Москва — '+route.city;
  $('#route-sub').textContent = route.label;
  $('#route-desc').textContent = route.description;
  const price = quote(route.car,route.days,false);
  $('#route-offer').textContent = models[route.car].name+' · '+money(price.rent)+' за '+route.days+' сут. без допуслуг';
  $('#route-car').textContent = 'Выбрать маршрут и машину';
}
function openTrip(key) {
  trip.model = key;
  render();
  dialog.showModal();
  dialog.scrollTop = 0;
}
for (const tier of tiers) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = tier.label;
  button.append(document.createElement('strong'));
  button.addEventListener('click',() => {setDuration(tier.min); render();});
  $('#tier-buttons').append(button);
}
dateFields.forEach(field => field.addEventListener('input',() => {
  const previousDays = tripDays() || 1;
  trip[field.dataset.date] = field.value;
  if (field.dataset.date === 'start' && trip.start >= today && trip.end <= trip.start) setDuration(previousDays);
  render();
}));
document.querySelectorAll('[data-days]').forEach(button => button.addEventListener('click',() => {
  setDuration(Number(button.dataset.days));
  render();
}));
extraFields.forEach(field => field.addEventListener('change',render));
$('#trip-model').addEventListener('change',event => {trip.model=event.target.value;render();});
document.querySelectorAll('[data-route]').forEach(button => button.addEventListener('click',() => {
  previewRoute=button.dataset.route;
  renderRoute();
}));
$('#route-car').addEventListener('click',() => {
  const route = routes[previewRoute];
  if (trip.route !== previewRoute || !tripDays()) setDuration(route.days);
  trip.route = previewRoute;
  openTrip(route.car);
});
$('#clear-route').addEventListener('click',() => {trip.route=null;render();});
document.querySelectorAll('[data-choose]').forEach(button => button.addEventListener('click',() => openTrip(button.dataset.choose)));
dialog.querySelector('.close').addEventListener('click',() => dialog.close());
dialog.addEventListener('click',event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
$('#trip').addEventListener('submit',event => {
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
});
renderRoute();
render();

