const models = {
  sport: {name:'Chevrolet Corvette C7', rate:18000, description:'Низкая посадка, длинный капот и открытая дорога. Для поездки, в которой главное — сам путь.'},
  touring: {name:'BMW M4', rate:16000, description:'Двухдверное купе для вечернего маршрута за пределами центра и поездки вдвоём на выходные.'},
  suv: {name:'Range Rover Sport', rate:21000, description:'Высокая посадка и просторный салон. Для длинного уикенда с компанией и полным багажником.'}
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
let routeKey = 'short';
document.querySelectorAll('[data-route]').forEach(button => button.addEventListener('click', () => {
  routeKey = button.dataset.route;
  const route = routes[routeKey];
  document.querySelectorAll('[data-route]').forEach(item => item.setAttribute('aria-pressed',String(item === button)));
  document.querySelector('#track').setAttribute('d',route.path);
  document.querySelector('#destination').setAttribute('transform','translate(' + route.point + ')');
  document.querySelector('#dest-label').textContent = route.city;
  document.querySelector('#route-title').textContent = 'Москва — ' + route.city;
  document.querySelector('#route-sub').textContent = route.label;
  document.querySelector('#route-desc').textContent = route.description;
  document.querySelector('#route-car').textContent = 'Рассчитать поездку на ' + models[route.car].name;
}));
const dialog = document.querySelector('#rental');
const pickup = document.querySelector('#pickup');
const dropoff = document.querySelector('#dropoff');
const total = document.querySelector('#total');
const breakdown = document.querySelector('#breakdown');
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const pad = number => String(number).padStart(2,'0');
function localDate(date) {
  return [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-');
}
function afterDate(value, days) {
  const date = new Date(value + 'T12:00:00');
  date.setDate(date.getDate()+days);
  return localDate(date);
}
let currentModel = 'sport';
let itinerary = '';
function updatePrice() {
  const days = (dropoff.valueAsNumber - pickup.valueAsNumber) / 86400000;
  if (!pickup.validity.valid || !dropoff.validity.valid || !Number.isInteger(days) || days < 1) {
    total.value = '—';
    breakdown.textContent = 'Укажите дату возврата позже получения.';
    return;
  }
  const rate = models[currentModel].rate;
  total.value = money(rate * days);
  breakdown.textContent = days + ' сут. × ' + money(rate);
}
function openTrip(key, route) {
  currentModel = key;
  itinerary = route ? 'Москва — ' + route.city : '';
  pickup.min = localDate(new Date());
  if (!pickup.value || pickup.value < pickup.min) pickup.value = afterDate(pickup.min,1);
  dropoff.min = afterDate(pickup.value,1);
  if (route || !dropoff.value || dropoff.value < dropoff.min) dropoff.value = afterDate(pickup.value,route ? route.days : 2);
  document.querySelector('#modal-model').textContent = models[key].name;
  document.querySelector('#modal-description').textContent = itinerary ? itinerary + '. ' + route.description : models[key].description;
  updatePrice();
  dialog.showModal();
}
document.querySelectorAll('[data-choose]').forEach(button => button.addEventListener('click',() => openTrip(button.dataset.choose)));
document.querySelector('#route-car').addEventListener('click',() => openTrip(routes[routeKey].car,routes[routeKey]));
dialog.querySelector('.close').addEventListener('click',() => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const rect = dialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
});
pickup.addEventListener('input',() => {
  if (pickup.value && pickup.validity.valid) {
    dropoff.min = afterDate(pickup.value,1);
    if (dropoff.value < dropoff.min) dropoff.value = dropoff.min;
  }
  updatePrice();
});
dropoff.addEventListener('input',updatePrice);
const displayDate = iso => new Date(iso + 'T12:00:00').toLocaleDateString('ru-RU');
document.querySelector('#trip').addEventListener('submit', event => {
  event.preventDefault();
  updatePrice();
  if (total.value === '—') return;
  const lines = ['APEX DRIVE CLUB — план поездки',models[currentModel].name,itinerary,
    'Получение: ' + displayDate(pickup.value), 'Возврат: ' + displayDate(dropoff.value),
    breakdown.textContent, 'Итого: ' + total.value, '', 'Демонстрационный тариф. Бронирование не оформляется.'];
  const href = URL.createObjectURL(new Blob(['\uFEFF',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}));
  const link = document.createElement('a');
  link.href = href;
  link.download = 'APEX — план поездки.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href),1000);
});
