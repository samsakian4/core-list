// ارقام فارسی/عربی و ممیز «/» «,» «٫» را به عدد تبدیل می‌کند
function num(s) {
  s = String(s).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/[٫\/,]/g, '.').trim();
  return /^(\d+(\.\d*)?|\.\d+)$/.test(s) ? Number(s) : NaN;
}

// weight kg, width mm, density g/cm3, h0 و h به mm، speed m/min، setup دقیقه
// حجم ثابت: طول خروجی = وزن / (چگالی × عرض × ضخامت خروجی)
function calc({ weight, width, density, h0, setup, passes }) {
  let hIn = h0, total = 0, run = 0;
  const rows = passes.map(({ h, speed }) => {
    const length = weight / (density * 1000 * (width / 1000) * (h / 1000));
    const time = length / speed;
    const row = { hIn, h, speed, length, time, reduction: (1 - h / hIn) * 100 };
    hIn = h; run += time; total += time + setup;
    return row;
  });
  return { rows, run, total, rate: weight / 1000 / (total / 60) };
}
if (typeof module !== 'undefined') module.exports = { num, calc };
