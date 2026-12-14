// Valores monetários: o banco guarda DECIMAL(14,2) e o JavaScript trabalha
// sempre com CENTAVOS inteiros, evitando erros de ponto flutuante (0.1 + 0.2).

function toCents(value) {
  if (value === null || value === undefined || value === '') return 0;
  if (typeof value === 'number') return Math.round(value * 100);
  const str = String(value).trim();
  const negative = str.startsWith('-');
  const [intPart, decPart = ''] = str.replace('-', '').split('.');
  const cents = Number(intPart || 0) * 100 + Number((decPart + '00').slice(0, 2));
  return negative ? -cents : cents;
}

// Centavos -> string decimal aceita pelo PostgreSQL ("1234.50")
function fromCents(cents) {
  const negative = cents < 0;
  const abs = Math.abs(Math.round(cents));
  const str = `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
  return negative ? `-${str}` : str;
}

// Centavos -> número em reais para a resposta JSON (ex.: 1234.5)
function toReais(cents) {
  return Math.round(cents) / 100;
}

module.exports = { toCents, fromCents, toReais };
