// Datas no formato YYYY-MM-DD (DATEONLY), sem problemas de fuso horário.

function today() {
  // Data atual no fuso de Brasília
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

function pad(n) {
  return String(n).padStart(2, '0');
}

function monthRange(year, month) {
  const last = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start: `${year}-${pad(month)}-01`, end: `${year}-${pad(month)}-${pad(last)}` };
}

// Lista dos últimos N meses terminando em (year, month), do mais antigo ao mais recente
function lastMonths(year, month, count) {
  const result = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(year, month - 1 - i, 1));
    result.push({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 });
  }
  return result;
}

function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

module.exports = { today, monthRange, lastMonths, addDays, pad };
