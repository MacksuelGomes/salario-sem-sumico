'use strict';
const KEY = 'salario-sem-sumico-v1';
const $ = id => document.getElementById(id);
const fmt = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const hojeISO = () => new Date().toISOString().slice(0, 10);

function padrao() {
  const d = new Date(); d.setDate(d.getDate() + 24);
  return { renda: 2800, reservado: 1900, pagamento: d.toISOString().slice(0, 10), ficticio: true,
    gastos: [
      { id: 1, desc: 'Mercado da semana (exemplo fictício)', valor: 86.40, cat: 'Mercado', data: hojeISO() },
      { id: 2, desc: 'Delivery (exemplo fictício)', valor: 42.90, cat: 'Delivery/Lazer', data: hojeISO() }
    ] };
}
let estado;
try { estado = JSON.parse(localStorage.getItem(KEY)) || padrao(); } catch (e) { estado = padrao(); }
function salvar() { localStorage.setItem(KEY, JSON.stringify(estado)); }

function diasRestantes() {
  const fim = new Date(estado.pagamento + 'T12:00:00');
  const hoje = new Date(); hoje.setHours(12, 0, 0, 0);
  return Math.max(1, Math.round((fim - hoje) / 86400000) + 1);
}
function render() {
  const livreInicial = estado.renda - estado.reservado;
  const totalGastos = estado.gastos.reduce((s, g) => s + g.valor, 0);
  const saldo = livreInicial - totalGastos;
  const dias = diasRestantes();
  const porDia = saldo / dias;
  const gastoHoje = estado.gastos.filter(g => g.data === hojeISO()).reduce((s, g) => s + g.valor, 0);
  $('porDia').textContent = fmt(Math.max(0, porDia));
  $('porDia').classList.toggle('neg', saldo < 0);
  $('saldoLivre').textContent = fmt(saldo);
  $('saldoLivre').classList.toggle('neg', saldo < 0);
  $('gastoHoje').textContent = fmt(gastoHoje);
  $('diasRest').textContent = dias;
  $('resumo').textContent = saldo < 0
    ? 'O livre estourou. Modo essencial até o pagamento — sem cartão para compensar.'
    : 'Gastando até esse valor por dia, você chega ao próximo pagamento sem furar o mês.' + (estado.ficticio ? ' (valores fictícios de exemplo)' : '');
  const usado = livreInicial > 0 ? Math.min(100, Math.max(0, totalGastos / livreInicial * 100)) : 100;
  $('barFill').style.width = usado + '%';
  $('barFill').style.background = usado > 85 ? '#b84a2b' : '#c9a227';
  $('renda').value = estado.renda || '';
  $('reservado').value = estado.reservado || '';
  $('pagamento').value = estado.pagamento;
  $('vazio').style.display = estado.gastos.length ? 'none' : 'block';
  $('lista').innerHTML = estado.gastos.slice().reverse().map(g =>
    '<li><div>' + escapeHtml(g.desc) + '<small>' + escapeHtml(g.cat) + ' · ' + g.data.split('-').reverse().join('/') + '</small></div>' +
    '<div><strong>' + fmt(g.valor) + '</strong> <button data-del="' + g.id + '" aria-label="Excluir">×</button></div></li>').join('');
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    estado.gastos = estado.gastos.filter(g => g.id !== Number(b.dataset.del)); salvar(); render();
  });
}
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

$('salvarMes').onclick = () => {
  estado.renda = parseFloat($('renda').value) || 0;
  estado.reservado = parseFloat($('reservado').value) || 0;
  estado.pagamento = $('pagamento').value || hojeISO();
  if (estado.ficticio) { estado.gastos = []; estado.ficticio = false; }
  salvar(); render();
  $('alerta').textContent = 'Mês salvo. Agora registre cada gasto e olhe o número do topo antes do Pix.';
};
$('addGasto').onclick = () => {
  const valor = parseFloat($('valor').value);
  if (!valor || valor <= 0) { $('alerta').textContent = 'Informe um valor maior que zero.'; return; }
  estado.gastos.push({ id: Date.now(), desc: $('desc').value.trim() || 'Gasto', valor, cat: $('cat').value, data: hojeISO() });
  $('desc').value = ''; $('valor').value = '';
  salvar(); render();
  const dias = diasRestantes();
  const saldo = estado.renda - estado.reservado - estado.gastos.reduce((s, g) => s + g.valor, 0);
  $('alerta').textContent = saldo >= 0
    ? 'Registrado. Novo limite: ' + fmt(saldo / dias) + ' por dia.'
    : 'Registrado. O livre estourou — modo essencial até o pagamento.';
};
$('reiniciar').onclick = () => {
  if (confirm('Apagar tudo e voltar aos exemplos fictícios?')) { estado = padrao(); salvar(); render(); }
};
render();
