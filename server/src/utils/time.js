// Утилиты для работы со временем: валидация формата ЧЧ:ММ и проверка пересечений интервалов.
function isValidTimeFormat(str) {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(str);
}

function timeToMinutes(str) {
  const [h, m] = str.split(':').map(Number);
  return h * 60 + m;
}

function intervalsOverlap(startA, endA, startB, endB) {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}

module.exports = {
  isValidTimeFormat,
  timeToMinutes,
  intervalsOverlap,
};
