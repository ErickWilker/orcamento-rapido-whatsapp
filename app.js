'use strict';
/* ============================================================
   Orçamento Rápido para WhatsApp
   App estático, sem API externa. Dados em localStorage.
   ============================================================ */

var LS_PRODUTOS = 'orcRapido.produtos.v1';
var LS_HISTORICO = 'orcRapido.historico.v1';
var LS_CONFIG = 'orcRapido.config.v1';

/* ---------- Utilidades ---------- */
function $(id) { return document.getElementById(id); }

function esc(texto) {
  return String(texto == null ? '' : texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

var fmtBRL = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
function moeda(valor) { return fmtBRL.format(Number(valor) || 0); }

function novoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function carregar(chave, padrao) {
  try {
    var bruto = localStorage.getItem(chave);
    if (!bruto) return padrao;
    var valor = JSON.parse(bruto);
    return valor == null ? padrao : valor;
  } catch (e) {
    return padrao;
  }
}
function salvar(chave, valor) {
  try { localStorage.setItem(chave, JSON.stringify(valor)); } catch (e) { /* armazenamento indisponível */ }
}

function dataBR(iso) {
  var d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function dataCurtaBR(date) {
  return date.toLocaleDateString('pt-BR');
}

/* Normaliza telefone brasileiro para uso no wa.me (só dígitos, com DDI 55) */
function normalizarFone(fone) {
  var digitos = String(fone || '').replace(/\D/g, '');
  if (!digitos) return '';
  if (digitos.length === 10 || digitos.length === 11) return '55' + digitos;
  return digitos;
}

/* ---------- Dados iniciais (demonstração: autopeças / oficina) ---------- */
function produtosDemonstracao() {
  return [
    { id: novoId(), nome: 'Troca de óleo + filtro de óleo', preco: 189.90 },
    { id: novoId(), nome: 'Bateria 60Ah (instalada)', preco: 449.00 },
    { id: novoId(), nome: 'Amortecedor dianteiro (unidade, instalado)', preco: 329.00 },
    { id: novoId(), nome: 'Alinhamento 3D', preco: 89.90 },
    { id: novoId(), nome: 'Balanceamento (4 rodas)', preco: 79.90 },
    { id: novoId(), nome: 'Pastilha de freio dianteira (par, instalada)', preco: 179.00 },
    { id: novoId(), nome: 'Kit correia dentada + tensor (instalado)', preco: 549.00 },
    { id: novoId(), nome: 'Revisão básica (óleo, filtros e inspeção de 20 itens)', preco: 349.00 },
    { id: novoId(), nome: 'Limpeza de bicos injetores', preco: 149.00 },
    { id: novoId(), nome: 'Troca de fluido de freio', preco: 119.00 }
  ];
}

function configPadrao() {
  return { empresa: 'Auto Peças & Serviços — Uberaba/MG', telefone: '', validadeDias: 7 };
}

/* ---------- Estado ---------- */
var produtos = carregar(LS_PRODUTOS, null);
if (!Array.isArray(produtos)) {
  produtos = produtosDemonstracao();
  salvar(LS_PRODUTOS, produtos);
}
var historico = carregar(LS_HISTORICO, []);
if (!Array.isArray(historico)) historico = [];
var config = Object.assign(configPadrao(), carregar(LS_CONFIG, {}));

var itens = [];               // itens do orçamento em montagem
var editandoProdutoId = null; // produto em edição no catálogo
var orcamentoAtualId = null;  // registro do histórico vinculado ao orçamento atual (após 1º envio)

/* ---------- Feedback ---------- */
function feedback(id, msg, erro) {
  var el = $(id);
  if (!el) return;
  el.textContent = msg || '';
  el.classList.toggle('erro', !!erro);
  if (msg) {
    setTimeout(function () { if (el.textContent === msg) el.textContent = ''; }, 5000);
  }
}

/* ============================================================
   CATÁLOGO DE PRODUTOS / SERVIÇOS
   ============================================================ */
function renderCatalogo() {
  var select = $('produtoSelect');
  select.innerHTML = '';
  if (produtos.length === 0) {
    var opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '— Nenhum produto cadastrado —';
    select.appendChild(opt);
  } else {
    produtos.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.nome + ' — ' + moeda(p.preco);
      select.appendChild(opt);
    });
  }

  var lista = $('catalogoLista');
  lista.innerHTML = '';
  $('catalogoVazio').style.display = produtos.length === 0 ? 'block' : 'none';
  produtos.forEach(function (p) {
    var li = document.createElement('li');
    li.innerHTML =
      '<div class="prod-info"><span class="prod-nome">' + esc(p.nome) + '</span></div>' +
      '<span class="prod-preco">' + moeda(p.preco) + '</span>' +
      '<button type="button" class="btn-mini" data-editar="' + p.id + '">Editar</button>' +
      '<button type="button" class="btn-mini perigo" data-excluir="' + p.id + '">Excluir</button>';
    lista.appendChild(li);
  });

  lista.querySelectorAll('[data-editar]').forEach(function (btn) {
    btn.addEventListener('click', function () { iniciarEdicaoProduto(btn.getAttribute('data-editar')); });
  });
  lista.querySelectorAll('[data-excluir]').forEach(function (btn) {
    btn.addEventListener('click', function () { excluirProduto(btn.getAttribute('data-excluir')); });
  });
}

function iniciarEdicaoProduto(id) {
  var p = produtos.find(function (x) { return x.id === id; });
  if (!p) return;
  editandoProdutoId = id;
  $('prodNome').value = p.nome;
  $('prodPreco').value = p.preco;
  $('produtoFormTitulo').textContent = 'Editar produto / serviço';
  $('btnCancelarEdicao').hidden = false;
  $('prodNome').focus();
}

function cancelarEdicaoProduto() {
  editandoProdutoId = null;
  $('prodNome').value = '';
  $('prodPreco').value = '';
  $('produtoFormTitulo').textContent = 'Cadastrar produto / serviço';
  $('btnCancelarEdicao').hidden = true;
}

function salvarProduto() {
  var nome = $('prodNome').value.trim();
  var preco = parseFloat($('prodPreco').value);
  if (!nome) { feedback('produtoFeedback', 'Informe o nome do produto/serviço.', true); return; }
  if (isNaN(preco) || preco < 0) { feedback('produtoFeedback', 'Informe um preço válido.', true); return; }

  if (editandoProdutoId) {
    var p = produtos.find(function (x) { return x.id === editandoProdutoId; });
    if (p) { p.nome = nome; p.preco = preco; }
    feedback('produtoFeedback', 'Produto atualizado.');
  } else {
    produtos.push({ id: novoId(), nome: nome, preco: preco });
    feedback('produtoFeedback', 'Produto cadastrado no catálogo.');
  }
  salvar(LS_PRODUTOS, produtos);
  cancelarEdicaoProduto();
  renderCatalogo();
}

function excluirProduto(id) {
  var p = produtos.find(function (x) { return x.id === id; });
  if (!p) return;
  if (!window.confirm('Excluir "' + p.nome + '" do catálogo?')) return;
  produtos = produtos.filter(function (x) { return x.id !== id; });
  salvar(LS_PRODUTOS, produtos);
  if (editandoProdutoId === id) cancelarEdicaoProduto();
  renderCatalogo();
  feedback('produtoFeedback', 'Produto excluído.');
}

/* ============================================================
   MONTAGEM DO ORÇAMENTO
   ============================================================ */
function adicionarItem(nome, preco, qtd) {
  qtd = Math.max(1, parseInt(qtd, 10) || 1);
  var existente = itens.find(function (i) { return i.nome === nome && i.preco === preco; });
  if (existente) {
    existente.qtd += qtd;
  } else {
    itens.push({ nome: nome, preco: preco, qtd: qtd });
  }
  renderItens();
}

function adicionarDoCatalogo() {
  var id = $('produtoSelect').value;
  var p = produtos.find(function (x) { return x.id === id; });
  if (!p) { feedback('feedback', 'Cadastre um produto no catálogo primeiro.', true); return; }
  adicionarItem(p.nome, p.preco, $('itemQtd').value);
  $('itemQtd').value = 1;
  feedback('feedback', 'Item adicionado: ' + p.nome);
}

function adicionarAvulso() {
  var nome = $('avulsoNome').value.trim();
  var preco = parseFloat($('avulsoPreco').value);
  if (!nome) { feedback('feedback', 'Descreva o item avulso.', true); return; }
  if (isNaN(preco) || preco < 0) { feedback('feedback', 'Informe o preço do item avulso.', true); return; }
  adicionarItem(nome, preco, $('avulsoQtd').value);
  $('avulsoNome').value = '';
  $('avulsoPreco').value = '';
  $('avulsoQtd').value = 1;
  feedback('feedback', 'Item avulso adicionado.');
}

function renderItens() {
  var corpo = $('itensCorpo');
  corpo.innerHTML = '';
  $('itensVazio').style.display = itens.length === 0 ? 'block' : 'none';
  $('itensTabela').hidden = itens.length === 0;

  itens.forEach(function (item, idx) {
    var tr = document.createElement('tr');
    tr.innerHTML =
      '<td>' + esc(item.nome) + '</td>' +
      '<td><span class="qtd-controle">' +
        '<button type="button" data-menos="' + idx + '" aria-label="Diminuir">−</button>' +
        '<strong>' + item.qtd + '</strong>' +
        '<button type="button" data-mais="' + idx + '" aria-label="Aumentar">+</button>' +
      '</span></td>' +
      '<td>' + moeda(item.preco) + '</td>' +
      '<td><strong>' + moeda(item.preco * item.qtd) + '</strong></td>' +
      '<td><button type="button" class="btn-remover" data-remover="' + idx + '" aria-label="Remover item">✕</button></td>';
    corpo.appendChild(tr);
  });

  corpo.querySelectorAll('[data-mais]').forEach(function (b) {
    b.addEventListener('click', function () { itens[+b.getAttribute('data-mais')].qtd++; renderItens(); });
  });
  corpo.querySelectorAll('[data-menos]').forEach(function (b) {
    b.addEventListener('click', function () {
      var i = itens[+b.getAttribute('data-menos')];
      i.qtd = Math.max(1, i.qtd - 1);
      renderItens();
    });
  });
  corpo.querySelectorAll('[data-remover]').forEach(function (b) {
    b.addEventListener('click', function () { itens.splice(+b.getAttribute('data-remover'), 1); renderItens(); });
  });

  atualizarTotais();
}

function calcularTotais() {
  var subtotal = itens.reduce(function (s, i) { return s + i.preco * i.qtd; }, 0);
  var descValor = parseFloat($('descontoValor').value) || 0;
  var desconto = 0;
  if ($('descontoTipo').value === 'pct') {
    var pct = Math.min(100, Math.max(0, descValor));
    desconto = subtotal * (pct / 100);
  } else {
    desconto = Math.min(subtotal, Math.max(0, descValor));
  }
  return { subtotal: subtotal, desconto: desconto, total: subtotal - desconto };
}

function validadeDiasAtual() {
  var v = parseInt($('validadeDias').value, 10);
  return isNaN(v) || v < 1 ? (config.validadeDias || 7) : v;
}
function dataValidade() {
  var d = new Date();
  d.setDate(d.getDate() + validadeDiasAtual());
  return d;
}

function atualizarTotais() {
  var t = calcularTotais();
  $('txtSubtotal').textContent = moeda(t.subtotal);
  $('txtDesconto').textContent = '− ' + moeda(t.desconto);
  $('txtTotal').textContent = moeda(t.total);
  $('txtValidade').textContent = itens.length
    ? 'Orçamento válido até ' + dataCurtaBR(dataValidade()) + ' (' + validadeDiasAtual() + ' dias).'
    : '';
}

/* ---------- Monta o objeto do orçamento atual ---------- */
function montarOrcamento() {
  var t = calcularTotais();
  return {
    cliente: $('clienteNome').value.trim(),
    clienteFone: $('clienteFone').value.trim(),
    itens: itens.map(function (i) { return { nome: i.nome, preco: i.preco, qtd: i.qtd }; }),
    subtotal: t.subtotal,
    desconto: t.desconto,
    total: t.total,
    validadeDias: validadeDiasAtual(),
    validadeAte: dataValidade().toISOString(),
    observacoes: $('observacoes').value.trim(),
    empresa: config.empresa,
    empresaFone: config.telefone
  };
}

function validarOrcamento() {
  if (itens.length === 0) {
    feedback('feedback', 'Adicione pelo menos um item ao orçamento.', true);
    return false;
  }
  if (!$('clienteNome').value.trim()) {
    feedback('feedback', 'Informe o nome do cliente antes de enviar.', true);
    $('clienteNome').focus();
    return false;
  }
  return true;
}

/* ---------- Texto formatado do orçamento ---------- */
function textoOrcamento(o) {
  var linhas = [];
  linhas.push('*ORÇAMENTO — ' + (o.empresa || 'Minha Empresa') + '*');
  linhas.push('--------------------------------');
  linhas.push('Cliente: ' + o.cliente);
  linhas.push('');
  linhas.push('*Itens:*');
  o.itens.forEach(function (i) {
    linhas.push('• ' + i.qtd + 'x ' + i.nome + ' — ' + moeda(i.preco * i.qtd));
  });
  linhas.push('');
  if (o.desconto > 0) {
    linhas.push('Subtotal: ' + moeda(o.subtotal));
    linhas.push('Desconto: − ' + moeda(o.desconto));
  }
  linhas.push('*TOTAL: ' + moeda(o.total) + '*');
  linhas.push('Válido até: ' + dataCurtaBR(new Date(o.validadeAte)));
  if (o.observacoes) {
    linhas.push('');
    linhas.push(o.observacoes);
  }
  if (o.empresaFone) {
    linhas.push('');
    linhas.push('Qualquer dúvida, chama a gente: ' + o.empresaFone);
  }
  linhas.push('');
  linhas.push('É só responder *APROVADO* aqui que já reservo pra você. 👍');
  return linhas.join('\n');
}

/* ---------- Histórico ---------- */
function registrarNoHistorico(o) {
  if (orcamentoAtualId) {
    var idx = historico.findIndex(function (h) { return h.id === orcamentoAtualId; });
    if (idx >= 0) {
      var status = historico[idx].status;
      var criadoEm = historico[idx].criadoEm;
      historico[idx] = Object.assign({}, o, { id: orcamentoAtualId, status: status, criadoEm: criadoEm, atualizadoEm: new Date().toISOString() });
      salvar(LS_HISTORICO, historico);
      renderHistorico();
      return;
    }
  }
  var registro = Object.assign({}, o, {
    id: novoId(),
    status: 'pendente',
    criadoEm: new Date().toISOString(),
    atualizadoEm: new Date().toISOString()
  });
  orcamentoAtualId = registro.id;
  historico.unshift(registro);
  salvar(LS_HISTORICO, historico);
  renderHistorico();
}

function renderHistorico() {
  var lista = $('historicoLista');
  lista.innerHTML = '';
  $('historicoVazio').style.display = historico.length === 0 ? 'block' : 'none';

  var agora = new Date();
  var somaAprovadosMes = 0, qtdAprovadosMes = 0, qtdPendentes = 0;
  historico.forEach(function (h) {
    var d = new Date(h.criadoEm);
    var mesmoMes = d.getMonth() === agora.getMonth() && d.getFullYear() === agora.getFullYear();
    if (h.status === 'aprovado' && mesmoMes) { somaAprovadosMes += h.total; qtdAprovadosMes++; }
    if (h.status === 'pendente') qtdPendentes++;
  });
  $('resumoAprovadosMes').textContent = moeda(somaAprovadosMes);
  $('resumoQtdAprovados').textContent = String(qtdAprovadosMes);
  $('resumoQtdPendentes').textContent = String(qtdPendentes);

  var rotulos = { pendente: '⏳ Pendente', aprovado: '✅ Aprovado', recusado: '❌ Recusado' };
  historico.forEach(function (h) {
    var li = document.createElement('li');
    var itensTxt = h.itens.map(function (i) { return i.qtd + 'x ' + i.nome; }).join(' · ');
    var chips = ['pendente', 'aprovado', 'recusado'].map(function (s) {
      var sel = h.status === s ? ' sel-' + s : '';
      return '<button type="button" class="chip' + sel + '" data-status="' + s + '" data-id="' + h.id + '">' + rotulos[s] + '</button>';
    }).join('');
    li.innerHTML =
      '<div class="hist-topo"><span class="hist-cliente">' + esc(h.cliente) + '</span>' +
      '<span class="hist-total">' + moeda(h.total) + '</span></div>' +
      '<p class="hist-meta">' + dataBR(h.criadoEm) + ' · válido até ' + dataCurtaBR(new Date(h.validadeAte)) + '</p>' +
      '<p class="hist-itens">' + esc(itensTxt) + '</p>' +
      '<div class="hist-acoes">' + chips +
      '<button type="button" class="btn-mini hist-reenviar" data-reenviar="' + h.id + '">Reenviar no WhatsApp</button>' +
      '<button type="button" class="btn-mini perigo" data-apagar="' + h.id + '">Apagar</button></div>';
    lista.appendChild(li);
  });

  lista.querySelectorAll('[data-status]').forEach(function (b) {
    b.addEventListener('click', function () { mudarStatus(b.getAttribute('data-id'), b.getAttribute('data-status')); });
  });
  lista.querySelectorAll('[data-reenviar]').forEach(function (b) {
    b.addEventListener('click', function () { reenviarWhats(b.getAttribute('data-reenviar')); });
  });
  lista.querySelectorAll('[data-apagar]').forEach(function (b) {
    b.addEventListener('click', function () { apagarRegistro(b.getAttribute('data-apagar')); });
  });
}

function mudarStatus(id, status) {
  var h = historico.find(function (x) { return x.id === id; });
  if (!h) return;
  h.status = status;
  h.atualizadoEm = new Date().toISOString();
  salvar(LS_HISTORICO, historico);
  renderHistorico();
}

function apagarRegistro(id) {
  if (!window.confirm('Apagar este orçamento do histórico?')) return;
  historico = historico.filter(function (x) { return x.id !== id; });
  if (orcamentoAtualId === id) orcamentoAtualId = null;
  salvar(LS_HISTORICO, historico);
  renderHistorico();
}

function abrirWhats(texto, fone) {
  var numero = normalizarFone(fone);
  var url = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(texto);
  window.open(url, '_blank');
}

function reenviarWhats(id) {
  var h = historico.find(function (x) { return x.id === id; });
  if (!h) return;
  abrirWhats(textoOrcamento(h), h.clienteFone);
}

/* ============================================================
   AÇÕES DO ORÇAMENTO
   ============================================================ */
function enviarWhats() {
  if (!validarOrcamento()) return;
  var o = montarOrcamento();
  registrarNoHistorico(o);
  abrirWhats(textoOrcamento(o), o.clienteFone);
  feedback('feedback', 'Orçamento salvo no histórico e WhatsApp aberto com a mensagem pronta. É só apertar enviar lá!');
}

function copiarTexto() {
  if (!validarOrcamento()) return;
  var texto = textoOrcamento(montarOrcamento());
  function ok() { feedback('feedback', 'Texto do orçamento copiado. Cole onde quiser (WhatsApp, e-mail...).'); }
  function fallback() {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); ok(); }
    catch (e) { feedback('feedback', 'Não foi possível copiar automaticamente.', true); }
    document.body.removeChild(ta);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(texto).then(ok, fallback);
  } else {
    fallback();
  }
}

function imprimir() {
  if (!validarOrcamento()) return;
  var o = montarOrcamento();
  registrarNoHistorico(o);

  var linhasItens = o.itens.map(function (i) {
    return '<tr><td>' + esc(i.nome) + '</td><td style="text-align:center">' + i.qtd + '</td>' +
      '<td style="text-align:right">' + moeda(i.preco) + '</td>' +
      '<td style="text-align:right">' + moeda(i.preco * i.qtd) + '</td></tr>';
  }).join('');

  var blocoDesconto = o.desconto > 0
    ? '<p>Subtotal: ' + moeda(o.subtotal) + '<br>Desconto: − ' + moeda(o.desconto) + '</p>'
    : '';

  var html =
    '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8">' +
    '<title>Orçamento — ' + esc(o.cliente) + '</title>' +
    '<style>' +
    'body{font-family:Arial,sans-serif;color:#222;margin:40px;font-size:14px}' +
    'h1{font-size:20px;margin:0} .fone{color:#555;margin:2px 0 18px}' +
    'table{width:100%;border-collapse:collapse;margin:16px 0}' +
    'th,td{border-bottom:1px solid #ccc;padding:8px 6px;text-align:left}' +
    'th{background:#f2f2f2} .total{font-size:18px;font-weight:bold;margin-top:10px}' +
    '.obs{margin-top:16px;color:#333;white-space:pre-wrap} .validade{color:#555}' +
    '@media print{body{margin:20px}}' +
    '</style></head><body>' +
    '<h1>' + esc(o.empresa || 'Minha Empresa') + '</h1>' +
    (o.empresaFone ? '<p class="fone">' + esc(o.empresaFone) + '</p>' : '') +
    '<h2 style="font-size:16px">Orçamento</h2>' +
    '<p><strong>Cliente:</strong> ' + esc(o.cliente) + '<br>' +
    '<strong>Data:</strong> ' + dataCurtaBR(new Date()) + '<br>' +
    '<span class="validade"><strong>Válido até:</strong> ' + dataCurtaBR(new Date(o.validadeAte)) + '</span></p>' +
    '<table><thead><tr><th>Item</th><th style="text-align:center">Qtd.</th>' +
    '<th style="text-align:right">Preço</th><th style="text-align:right">Subtotal</th></tr></thead>' +
    '<tbody>' + linhasItens + '</tbody></table>' +
    blocoDesconto +
    '<p class="total">TOTAL: ' + moeda(o.total) + '</p>' +
    (o.observacoes ? '<p class="obs">' + esc(o.observacoes) + '</p>' : '') +
    '<p style="margin-top:28px;color:#555">Obrigado pela preferência!</p>' +
    '<script>window.onload=function(){window.print();};<\/script>' +
    '</body></html>';

  var janela = window.open('', '_blank');
  if (!janela) {
    feedback('feedback', 'O navegador bloqueou a janela de impressão. Libere os pop-ups e tente de novo.', true);
    return;
  }
  janela.document.open();
  janela.document.write(html);
  janela.document.close();
  feedback('feedback', 'Orçamento salvo no histórico. Na janela de impressão, escolha "Salvar como PDF" se quiser o arquivo.');
}

function novoOrcamento() {
  itens = [];
  orcamentoAtualId = null;
  $('clienteNome').value = '';
  $('clienteFone').value = '';
  $('descontoValor').value = 0;
  $('descontoTipo').value = 'pct';
  $('validadeDias').value = config.validadeDias || 7;
  $('observacoes').value = '';
  renderItens();
  feedback('feedback', 'Novo orçamento iniciado.');
  $('clienteNome').focus();
}

/* ============================================================
   CONFIGURAÇÕES
   ============================================================ */
function aplicarConfig() {
  $('empresaNomeTopo').textContent = config.empresa || 'Minha Empresa';
  $('cfgEmpresa').value = config.empresa || '';
  $('cfgFone').value = config.telefone || '';
  $('cfgValidade').value = config.validadeDias || 7;
  document.title = 'Orçamento Rápido — ' + (config.empresa || 'WhatsApp');
}

function salvarConfig() {
  config.empresa = $('cfgEmpresa').value.trim() || 'Minha Empresa';
  config.telefone = $('cfgFone').value.trim();
  var v = parseInt($('cfgValidade').value, 10);
  config.validadeDias = isNaN(v) || v < 1 ? 7 : v;
  salvar(LS_CONFIG, config);
  aplicarConfig();
  $('validadeDias').value = config.validadeDias;
  atualizarTotais();
  feedback('configFeedback', 'Configurações salvas.');
}

/* ============================================================
   ABAS E LIGAÇÃO DOS EVENTOS
   ============================================================ */
function trocarAba(nome) {
  document.querySelectorAll('.aba').forEach(function (b) {
    b.classList.toggle('ativa', b.getAttribute('data-aba') === nome);
  });
  document.querySelectorAll('.painel').forEach(function (p) {
    p.classList.toggle('ativa', p.id === 'aba-' + nome);
  });
}

function iniciar() {
  document.querySelectorAll('.aba').forEach(function (b) {
    b.addEventListener('click', function () { trocarAba(b.getAttribute('data-aba')); });
  });

  $('btnAddItem').addEventListener('click', adicionarDoCatalogo);
  $('btnAddAvulso').addEventListener('click', adicionarAvulso);
  $('btnSalvarProduto').addEventListener('click', salvarProduto);
  $('btnCancelarEdicao').addEventListener('click', cancelarEdicaoProduto);

  $('descontoValor').addEventListener('input', atualizarTotais);
  $('descontoTipo').addEventListener('change', atualizarTotais);
  $('validadeDias').addEventListener('input', atualizarTotais);

  $('btnWhats').addEventListener('click', enviarWhats);
  $('btnCopiar').addEventListener('click', copiarTexto);
  $('btnImprimir').addEventListener('click', imprimir);
  $('btnNovo').addEventListener('click', novoOrcamento);
  $('btnSalvarConfig').addEventListener('click', salvarConfig);

  aplicarConfig();
  $('validadeDias').value = config.validadeDias || 7;
  renderCatalogo();
  renderItens();
  renderHistorico();
}

document.addEventListener('DOMContentLoaded', iniciar);
