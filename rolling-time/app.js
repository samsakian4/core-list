const $ = id => document.getElementById(id);
const KEY = 'rolling-time';
const FIELDS = ['weight', 'width', 'unit', 'h0', 'density', 'setup'];
let passes = [{ h: '', speed: '' }];
let unit = 'mm';

try {
  const s = JSON.parse(localStorage.getItem(KEY));
  if (s) { FIELDS.forEach(f => { $(f).value = s[f]; }); passes = s.passes; unit = s.unit; }
} catch (e) {}

const fmt = (n, d = 1) => n.toLocaleString('en-US', { maximumFractionDigits: d });
const clock = min => {
  const s = Math.round(min * 60), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
  return (h ? h + ' ساعت و ' : '') + (h || m ? m + ' دقیقه و ' : '') + (s % 60) + ' ثانیه';
};

function drawPasses() {
  $('passes').innerHTML = passes.map((p, i) => `<div class="pass">
    <label>ضخامت خروجی پاس ${i + 1}<input data-i="${i}" data-k="h" inputmode="decimal"></label>
    <label>سرعت (m/min)<input data-i="${i}" data-k="speed" inputmode="decimal"></label>
    <button type="button" class="del" data-del="${i}" aria-label="حذف پاس ${i + 1}" ${passes.length < 2 ? 'disabled' : ''}>×</button></div>`).join('');
  $('passes').querySelectorAll('input').forEach(el => { el.value = passes[el.dataset.i][el.dataset.k]; });
}

function update() {
  const state = Object.fromEntries(FIELDS.map(f => [f, $(f).value]));
  try { localStorage.setItem(KEY, JSON.stringify({ ...state, passes })); } catch (e) {}

  const scale = $('unit').value === 'um' ? 0.001 : 1;
  let missing = false, bad = '';
  const read = (el, zeroOk) => {
    const v = num(el.value);
    const ok = zeroOk ? v >= 0 : v > 0;
    el.setAttribute('aria-invalid', el.value !== '' && !ok);
    if (el.value === '') missing = true; else if (!ok) bad = 'عدد واردشده درست نیست';
    return v;
  };
  const input = {
    weight: read($('weight')), width: read($('width')), density: read($('density')),
    h0: read($('h0')) * scale, setup: read($('setup'), true), passes: []
  };
  let prev = input.h0;
  const inputs = $('passes').querySelectorAll('input');
  for (let i = 0; i < inputs.length; i += 2) {
    const h = read(inputs[i]) * scale, speed = read(inputs[i + 1]);
    if (h >= prev) {
      inputs[i].setAttribute('aria-invalid', true);
      bad = `ضخامت خروجی پاس ${i / 2 + 1} باید کمتر از ضخامت ورودی آن باشد`;
    }
    prev = h;
    input.passes.push({ h, speed });
  }
  if (bad) return void ($('result').innerHTML = `<p class="err">${bad}</p>`);
  if (missing) return void ($('result').innerHTML = '<p class="mut">همه خانه‌ها را پر کنید</p>');

  const r = calc(input);
  $('result').innerHTML = `<p class="big">${clock(r.total)}</p>
    <p class="mut">زمان خالص نورد: ${clock(r.run)}، ظرفیت: <bdi>${fmt(r.rate, 2)}</bdi> تن بر ساعت</p>
    <div class="scroll"><table><thead><tr><th>پاس</th><th>ضخامت (${scale === 1 ? 'mm' : 'µm'})</th><th>کاهش</th><th>طول خروجی (m)</th><th>زمان (دقیقه)</th></tr></thead><tbody>` +
    r.rows.map((p, i) => `<tr><td>${i + 1}</td><td><bdi dir="ltr">${fmt(p.hIn / scale, 4)} → ${fmt(p.h / scale, 4)}</bdi></td>
      <td><bdi dir="ltr">${fmt(p.reduction)}%</bdi></td><td>${fmt(p.length, 0)}</td><td>${fmt(p.time)}</td></tr>`).join('') +
    '</tbody></table></div>';
}

$('add').onclick = () => { passes.push({ h: '', speed: '' }); drawPasses(); update(); };
$('passes').onclick = e => {
  const i = e.target.dataset.del;
  if (i !== undefined) { passes.splice(+i, 1); drawPasses(); update(); }
};
// تغییر واحد، عددهای واردشده را تبدیل می‌کند
$('unit').onchange = () => {
  const factor = $('unit').value === unit ? 1 : $('unit').value === 'um' ? 1000 : 0.001;
  unit = $('unit').value;
  const convert = s => num(s) >= 0 ? String(+(num(s) * factor).toPrecision(10)) : s;
  $('h0').value = convert($('h0').value);
  passes.forEach(p => { p.h = convert(p.h); });
  drawPasses(); update();
};
document.addEventListener('input', e => {
  const { i, k } = e.target.dataset;
  if (k) passes[i][k] = e.target.value;
  if (e.target.id !== 'unit') update();
});

drawPasses();
update();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
