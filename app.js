const $ = id => document.getElementById(id);
const KEY = 'core-list';
const SHEETS = { 76: 'لوله ۷۶', 152: 'لوله ۱۵۲' };
let data = { 76: [], 152: [] };
let sheet = '76';
let edit = -1;

try { Object.assign(data, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { alert('ذخیره نشد! همین حالا خروجی اکسل بگیرید.'); }
}

// ارقام فارسی/عربی و ممیز «/» یا «,» را به عدد تبدیل می‌کند
function num(s) {
  s = s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
       .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
       .replace(/[٫\/,]/g, '.').trim();
  return /^(\d+(\.\d+)?|\.\d+)$/.test(s) ? Number(s) : NaN;
}

// جمع تعداد به تفکیک عرض
function summary(key) {
  const sum = new Map();
  for (const r of data[key]) sum.set(r.w, (sum.get(r.w) || 0) + r.n);
  return [...sum].sort((a, b) => a[0] - b[0]);
}
const total = rows => rows.reduce((t, r) => t + r[1], 0);

function render() {
  const rows = data[sheet];
  $('list').innerHTML = !rows.length ? '<p class="empty">هنوز چیزی ثبت نشده</p>' :
    '<table><thead><tr><th>ردیف</th><th>عرض</th><th>تعداد</th><th></th></tr></thead><tbody>' +
    rows.map((r, i) => `<tr><td>${i + 1}</td><td>${r.w}</td><td>${r.n}</td>
      <td><button data-edit="${i}">ویرایش</button> <button class="del" data-del="${i}">حذف</button></td></tr>`).reverse().join('') +
    `</tbody><tfoot><tr><td colspan="2">جمع</td><td>${total(rows.map(r => [r.w, r.n]))}</td><td></td></tr></tfoot></table>`;

  $('tables').innerHTML = Object.entries(SHEETS).map(([key, name]) => {
    const s = summary(key);
    return `<div class="card"><h2>${name}</h2>` + (!s.length ? '<p class="empty">خالی</p>' :
      '<table><thead><tr><th>ردیف</th><th>عرض</th><th>تعداد</th></tr></thead><tbody>' +
      s.map(([w, n], i) => `<tr><td>${i + 1}</td><td>${w}</td><td>${n}</td></tr>`).join('') +
      `</tbody><tfoot><tr><td colspan="2">جمع کل</td><td>${total(s)}</td></tr></tfoot></table>`) + '</div>';
  }).join('');

  $('add').textContent = edit < 0 ? 'ثبت' : 'ذخیره ویرایش';
  $('cancel').hidden = edit < 0;
}

function reset() { edit = -1; $('form').reset(); render(); }

function choose(group, btn) {
  [...$(group).children].forEach(b => b.classList.toggle('on', b === btn));
}

$('views').onclick = e => {
  const view = e.target.dataset.view;
  if (!view) return;
  choose('views', e.target);
  $('entry').hidden = view !== 'entry';
  $('report').hidden = view !== 'report';
};

$('sheets').onclick = e => {
  if (!e.target.dataset.sheet) return;
  sheet = e.target.dataset.sheet;
  choose('sheets', e.target);
  reset();
};

$('width').onkeydown = e => {
  if (e.key === 'Enter') { e.preventDefault(); $('count').focus(); }
};

$('form').onsubmit = e => {
  e.preventDefault();
  const w = num($('width').value), n = num($('count').value);
  if (!(w > 0)) { alert('عرض را درست وارد کنید'); return $('width').focus(); }
  if (!(n > 0 && Number.isInteger(n))) { alert('تعداد باید عدد صحیح باشد'); return $('count').focus(); }
  if (edit < 0) data[sheet].push({ w, n }); else data[sheet][edit] = { w, n };
  save(); reset(); $('width').focus();
};

$('cancel').onclick = reset;

$('list').onclick = e => {
  const { edit: ed, del } = e.target.dataset;
  if (ed !== undefined) {
    edit = +ed;
    $('width').value = data[sheet][edit].w;
    $('count').value = data[sheet][edit].n;
    render(); $('width').focus();
  }
  if (del !== undefined && confirm('این ردیف حذف شود؟')) {
    data[sheet].splice(+del, 1);
    save(); reset();
  }
};

$('excel').onclick = () => {
  if (!data[76].length && !data[152].length) return alert('چیزی برای خروجی نیست');
  const book = Object.entries(SHEETS).map(([key, name]) => {
    const s = summary(key);
    return { name, rows: [['ردیف', 'عرض', 'تعداد'], ...s.map(([w, n], i) => [i + 1, w, n]), ['', 'جمع کل', total(s)]] };
  });
  const date = new Date().toLocaleDateString('fa-IR-u-nu-latn').replace(/\//g, '-');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(makeXlsx(book));
  a.download = `کر-سالن-سپراتور-${date}.xlsx`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
};

$('clear').onclick = () => {
  if (!confirm('همه ردیف‌های هر دو لوله پاک شود؟')) return;
  data = { 76: [], 152: [] };
  save(); reset();
};

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
