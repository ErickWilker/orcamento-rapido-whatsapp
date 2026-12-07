'use strict';
/* ============================================================
   Orçamento Rápido para WhatsApp
   App estático, sem API externa. Dados em localStorage.
   ============================================================ */

var LS_PRODUTOS = 'orcRapido.produtos.v1';
var LS_HISTORICO = 'orcRapido.historico.v1';
var LS_CONFIG = 'orcRapido.config.v1';
var LS_CLIENTES = 'orcRapido.clientes.v1';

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

function clientesDemonstracao() {
  return [
    { id: novoId(), nome: 'Carlos Silva', fone: '(34) 99988-1122', obs: 'Gol G5 2012 — placa ABC1D23' },
    { id: novoId(), nome: 'Maria Fernanda Costa', fone: '(34) 98877-4455', obs: 'Onix 2020 — revisão a cada 10 mil km' },
    { id: novoId(), nome: 'João Pedro Almeida', fone: '(34) 99655-9080', obs: 'Hilux — frota da fazenda, paga no faturamento' },
    { id: novoId(), nome: 'Auto Center do Zé', fone: '(34) 3332-7788', obs: 'Oficina parceira — compra peças no balcão, paga no Pix' }
  ];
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
var clientes = carregar(LS_CLIENTES, null);
if (!Array.isArray(clientes)) {
  clientes = clientesDemonstracao();
  salvar(LS_CLIENTES, clientes);
}

var itens = [];               // itens do orçamento em montagem
var editandoProdutoId = null; // produto em edição no catálogo
var editandoClienteId = null; // cliente em edição na agenda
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
   AGENDA DE CLIENTES
   ============================================================ */
/* Chave de comparação de telefone: só dígitos, sem o DDI 55.
   Assim "(34) 99988-1122", "34 99988-1122" e "+55 34 99988-1122"
   são reconhecidos como o mesmo cliente e ninguém é duplicado. */
function chaveFone(fone) {
  var d = String(fone || '').replace(/\D/g, '');
  if (d.length > 11 && d.indexOf('55') === 0) d = d.slice(2);
  return d;
}

function buscarClientePorFone(fone) {
  var chave = chaveFone(fone);
  if (!chave) return null;
  return clientes.find(function (c) { return chaveFone(c.fone) === chave; }) || null;
}

function salvarClientes() { salvar(LS_CLIENTES, clientes); }

/* Garante o cliente na agenda (usado no envio do orçamento e no
   seletor de contatos). Retorna { novo, cliente } ou null sem telefone. */
function garantirClienteNaAgenda(nome, fone, obs) {
  if (!chaveFone(fone)) return null;
  var existente = buscarClientePorFone(fone);
  if (existente) {
    if (!existente.nome && nome) existente.nome = nome;
    return { novo: false, cliente: existente };
  }
  var cliente = { id: novoId(), nome: (nome || 'Cliente').trim() || 'Cliente', fone: String(fone).trim(), obs: (obs || '').trim() };
  clientes.push(cliente);
  salvarClientes();
  renderClientes();
  return { novo: true, cliente: cliente };
}

function renderClientes() {
  var lista = $('clientesLista');
  if (!lista) return;
  var termo = ($('cliBusca') ? $('cliBusca').value : '').trim().toLowerCase();
  var termoDigitos = termo.replace(/\D/g, '');
  var visiveis = clientes.filter(function (c) {
    if (!termo) return true;
    if (c.nome.toLowerCase().indexOf(termo) >= 0) return true;
    if ((c.obs || '').toLowerCase().indexOf(termo) >= 0) return true;
    return termoDigitos.length >= 3 && chaveFone(c.fone).indexOf(termoDigitos) >= 0;
  });
  lista.innerHTML = '';
  $('clientesVazio').style.display = visiveis.length === 0 ? 'block' : 'none';
  $('clientesVazio').textContent = clientes.length === 0
    ? 'Nenhum cliente na agenda ainda. Cadastre acima ou importe os contatos do celular.'
    : 'Nenhum cliente encontrado para essa busca.';
  visiveis.forEach(function (c) {
    var li = document.createElement('li');
    var info = document.createElement('div');
    info.className = 'cliente-info';
    info.innerHTML = '<span class="cliente-nome">' + esc(c.nome) + '</span>' +
      '<span class="cliente-meta">' + esc(c.fone) + (c.obs ? ' · ' + esc(c.obs) : '') + '</span>';
    li.appendChild(info);

    var btnUsar = document.createElement('button');
    btnUsar.type = 'button';
    btnUsar.className = 'btn-mini';
    btnUsar.textContent = 'Usar no orçamento';
    btnUsar.addEventListener('click', function () { selecionarCliente(c.id); trocarAba('novo'); });
    li.appendChild(btnUsar);

    var btnEditar = document.createElement('button');
    btnEditar.type = 'button';
    btnEditar.className = 'btn-mini';
    btnEditar.textContent = 'Editar';
    btnEditar.addEventListener('click', function () { iniciarEdicaoCliente(c.id); });
    li.appendChild(btnEditar);

    var btnExcluir = document.createElement('button');
    btnExcluir.type = 'button';
    btnExcluir.className = 'btn-mini perigo';
    btnExcluir.textContent = 'Excluir';
    btnExcluir.addEventListener('click', function () { excluirCliente(c.id); });
    li.appendChild(btnExcluir);

    lista.appendChild(li);
  });
}

function selecionarCliente(id) {
  var c = clientes.find(function (x) { return x.id === id; });
  if (!c) return;
  $('clienteNome').value = c.nome;
  $('clienteFone').value = c.fone;
  $('buscaCliente').value = c.nome;
  $('sugestoesClientes').innerHTML = '';
  feedback('feedback', 'Cliente selecionado da agenda: ' + c.nome + '.');
}

function renderSugestoesClientes() {
  var caixa = $('sugestoesClientes');
  if (!caixa) return;
  var termo = $('buscaCliente').value.trim().toLowerCase();
  var termoDigitos = termo.replace(/\D/g, '');
  caixa.innerHTML = '';
  if (!termo) return;
  var achados = clientes.filter(function (c) {
    if (c.nome.toLowerCase().indexOf(termo) >= 0) return true;
    return termoDigitos.length >= 3 && chaveFone(c.fone).indexOf(termoDigitos) >= 0;
  }).slice(0, 8);
  achados.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'sugestao';
    b.innerHTML = '<strong>' + esc(c.nome) + '</strong> — ' + esc(c.fone) + (c.obs ? '<br><small>' + esc(c.obs) + '</small>' : '');
    b.addEventListener('click', function () { selecionarCliente(c.id); });
    caixa.appendChild(b);
  });
}

function iniciarEdicaoCliente(id) {
  var c = clientes.find(function (x) { return x.id === id; });
  if (!c) return;
  editandoClienteId = id;
  $('cliNome').value = c.nome;
  $('cliFone').value = c.fone;
  $('cliObs').value = c.obs || '';
  $('clienteFormTitulo').textContent = 'Editar cliente';
  $('btnCancelarEdicaoCliente').hidden = false;
  $('cliNome').focus();
}

function cancelarEdicaoCliente() {
  editandoClienteId = null;
  $('cliNome').value = '';
  $('cliFone').value = '';
  $('cliObs').value = '';
  $('clienteFormTitulo').textContent = 'Cadastrar cliente';
  $('btnCancelarEdicaoCliente').hidden = true;
}

function salvarCliente() {
  var nome = $('cliNome').value.trim();
  var fone = $('cliFone').value.trim();
  var obs = $('cliObs').value.trim();
  if (!nome) { feedback('clientesFeedback', 'Informe o nome do cliente.', true); return; }
  if (!chaveFone(fone)) { feedback('clientesFeedback', 'Informe o WhatsApp/telefone do cliente (com DDD).', true); return; }
  var duplicado = buscarClientePorFone(fone);
  if (duplicado && duplicado.id !== editandoClienteId) {
    feedback('clientesFeedback', 'Já existe um cliente com esse telefone: ' + duplicado.nome + '. Edite o cadastro dele em vez de duplicar.', true);
    return;
  }
  if (editandoClienteId) {
    var c = clientes.find(function (x) { return x.id === editandoClienteId; });
    if (c) { c.nome = nome; c.fone = fone; c.obs = obs; }
    feedback('clientesFeedback', 'Cliente atualizado.');
  } else {
    clientes.push({ id: novoId(), nome: nome, fone: fone, obs: obs });
    feedback('clientesFeedback', 'Cliente salvo na agenda.');
  }
  salvarClientes();
  cancelarEdicaoCliente();
  renderClientes();
}

function excluirCliente(id) {
  var c = clientes.find(function (x) { return x.id === id; });
  if (!c) return;
  if (!window.confirm('Excluir "' + c.nome + '" da agenda?')) return;
  clientes = clientes.filter(function (x) { return x.id !== id; });
  salvarClientes();
  if (editandoClienteId === id) cancelarEdicaoCliente();
  renderClientes();
  feedback('clientesFeedback', 'Cliente excluído da agenda.');
}

/* ---------- Novo cliente rápido (sem sair do orçamento) ---------- */
function abrirNovoClienteRapido() {
  var form = $('formClienteRapido');
  form.hidden = !form.hidden;
  if (!form.hidden) {
    $('ncNome').value = $('clienteNome').value;
    $('ncFone').value = $('clienteFone').value;
    $('ncObs').value = '';
    $('ncNome').focus();
  }
}

function salvarClienteRapido() {
  var nome = $('ncNome').value.trim();
  var fone = $('ncFone').value.trim();
  var obs = $('ncObs').value.trim();
  if (!nome) { feedback('feedback', 'Informe o nome do novo cliente.', true); return; }
  if (!chaveFone(fone)) { feedback('feedback', 'Informe o WhatsApp do novo cliente (com DDD).', true); return; }
  var res = garantirClienteNaAgenda(nome, fone, obs);
  if (res && !res.novo && obs && !res.cliente.obs) { res.cliente.obs = obs; salvarClientes(); renderClientes(); }
  $('clienteNome').value = nome;
  $('clienteFone').value = fone;
  $('buscaCliente').value = nome;
  $('formClienteRapido').hidden = true;
  feedback('feedback', res && res.novo
    ? 'Cliente "' + nome + '" salvo na agenda e selecionado.'
    : 'Esse telefone já estava na agenda — cliente selecionado, sem duplicar.');
}

/* ============================================================
   CONTATOS DO CELULAR — seletor nativo e importação de arquivo
   Limitação honesta: por privacidade, nenhum site lê a agenda
   inteira do celular sozinho. Ou o usuário ESCOLHE um contato no
   seletor nativo (Contact Picker API, Android/Chrome), ou ele
   EXPORTA um arquivo (.vcf/.csv) e importa aqui.
   ============================================================ */
var MSG_SEM_PICKER = 'Neste aparelho/navegador não dá para abrir a agenda do celular: o seletor de contatos de site funciona no Android com Chrome. Sem problema — cadastre o cliente aqui mesmo ou importe um arquivo de contatos (.vcf ou .csv) na aba Clientes: no celular, abra o app Contatos, exporte/compartilhe os contatos e traga o arquivo pra cá.';

function seletorContatosSuportado() {
  return !!(navigator.contacts && typeof navigator.contacts.select === 'function');
}

function pegarContatoCelular(origem) {
  var avisoId = origem === 'clientes' ? 'pickerAvisoCli' : 'pickerAvisoOrc';
  var feedbackId = origem === 'clientes' ? 'clientesFeedback' : 'feedback';
  var aviso = $(avisoId);
  if (!seletorContatosSuportado()) {
    if (aviso) { aviso.hidden = false; aviso.textContent = MSG_SEM_PICKER; }
    feedback(feedbackId, 'Seletor de contatos indisponível neste aparelho — veja o aviso na tela.', true);
    return;
  }
  var promessa;
  try {
    promessa = navigator.contacts.select(['name', 'tel'], { multiple: false });
  } catch (e) {
    if (aviso) { aviso.hidden = false; aviso.textContent = MSG_SEM_PICKER; }
    return;
  }
  if (!promessa || typeof promessa.then !== 'function') {
    if (aviso) { aviso.hidden = false; aviso.textContent = MSG_SEM_PICKER; }
    return;
  }
  promessa.then(function (selecionados) {
    if (!selecionados || selecionados.length === 0) return; // usuário cancelou
    var c = selecionados[0];
    var nome = (c.name && c.name[0]) ? String(c.name[0]).trim() : '';
    var fone = (c.tel && c.tel[0]) ? String(c.tel[0]).trim() : '';
    if (!chaveFone(fone)) {
      feedback(feedbackId, 'O contato escolhido não tem telefone. Escolha outro ou cadastre manualmente.', true);
      return;
    }
    var res = garantirClienteNaAgenda(nome || 'Cliente', fone, '');
    $('clienteNome').value = nome || (res ? res.cliente.nome : '');
    $('clienteFone').value = fone;
    $('buscaCliente').value = $('clienteNome').value;
    if (origem === 'clientes') renderClientes();
    feedback(feedbackId, 'Contato "' + $('clienteNome').value + '" trazido do celular e ' + (res && res.novo ? 'salvo na agenda.' : 'selecionado (já estava na agenda).'));
  }).catch(function () {
    if (aviso) {
      aviso.hidden = false;
      aviso.textContent = 'Não foi possível abrir o seletor de contatos agora. Você pode tentar de novo, cadastrar o cliente manualmente ou importar um arquivo (.vcf ou .csv) na aba Clientes.';
    }
  });
}

/* ---------- Importação de contatos: .vcf (vCard) e .csv ---------- */
function desescaparVCard(valor) {
  return String(valor || '').replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\').trim();
}

function parseVCard(texto) {
  var limpo = String(texto || '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n[ \t]/g, '');
  var blocos = limpo.split(/BEGIN:VCARD/i);
  var contatos = [];
  blocos.forEach(function (bloco) {
    if (bloco.indexOf('END:VCARD') < 0 && contatos.length === 0 && bloco.trim() === '') return;
    var nome = '';
    var mFn = bloco.match(/^FN[^:\n]*:(.+)$/m);
    if (mFn) nome = desescaparVCard(mFn[1]);
    if (!nome) {
      var mN = bloco.match(/^N[^:\n]*:(.+)$/m);
      if (mN) {
        var partes = mN[1].split(';').map(desescaparVCard);
        nome = ((partes[1] || '') + ' ' + (partes[0] || '')).trim() || (partes[2] || '');
      }
    }
    var fone = '';
    var linhasTel = bloco.match(/^.*TEL[^:\n]*:.+$/gm) || [];
    for (var i = 0; i < linhasTel.length; i++) {
      var valor = linhasTel[i].slice(linhasTel[i].indexOf(':') + 1).trim();
      valor = valor.replace(/^tel:/i, '').trim();
      if (valor.replace(/\D/g, '').length >= 8) { fone = valor; break; }
    }
    if (nome || fone) contatos.push({ nome: nome, fone: fone });
  });
  return contatos;
}

function dividirLinhaCSV(linha, sep) {
  var celulas = [], atual = '', dentroAspas = false;
  for (var i = 0; i < linha.length; i++) {
    var ch = linha[i];
    if (dentroAspas) {
      if (ch === '"') {
        if (linha[i + 1] === '"') { atual += '"'; i++; } else { dentroAspas = false; }
      } else { atual += ch; }
    } else if (ch === '"') { dentroAspas = true; }
    else if (ch === sep) { celulas.push(atual); atual = ''; }
    else { atual += ch; }
  }
  celulas.push(atual);
  return celulas.map(function (c) { return c.trim(); });
}

function parseCSVContatos(texto) {
  var linhas = String(texto || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(function (l) { return l.trim() !== ''; });
  if (linhas.length === 0) return [];
  var sep = linhas[0].split(';').length >= linhas[0].split(',').length ? ';' : ',';
  var linhasDados = linhas.map(function (l) { return dividirLinhaCSV(l, sep); });
  var idxNome = 0, idxFone = 1;
  var cabecalho = linhas[0].toLowerCase();
  if (cabecalho.indexOf('nome') >= 0 || cabecalho.indexOf('name') >= 0 || cabecalho.indexOf('tel') >= 0 || cabecalho.indexOf('fone') >= 0) {
    var cols = linhasDados[0].map(function (c) { return c.toLowerCase(); });
    cols.forEach(function (c, i) {
      if (c.indexOf('nome') >= 0 || c === 'name') idxNome = i;
      if (c.indexOf('tel') >= 0 || c.indexOf('fone') >= 0 || c.indexOf('whats') >= 0 || c.indexOf('celular') >= 0 || c.indexOf('phone') >= 0) idxFone = i;
    });
    linhasDados = linhasDados.slice(1);
  }
  return linhasDados.map(function (cols) {
    return { nome: (cols[idxNome] || '').trim(), fone: (cols[idxFone] || '').trim() };
  }).filter(function (c) { return c.nome || c.fone; });
}

/* Importa uma lista [{nome, fone}] para a agenda, sem duplicar.
   Retorna o resumo { adicionados, duplicados, semTelefone }. */
function importarContatosLista(lista) {
  var resumo = { adicionados: 0, duplicados: 0, semTelefone: 0 };
  (lista || []).forEach(function (c) {
    if (!chaveFone(c.fone)) { resumo.semTelefone++; return; }
    if (buscarClientePorFone(c.fone)) { resumo.duplicados++; return; }
    clientes.push({ id: novoId(), nome: (c.nome || 'Sem nome').trim() || 'Sem nome', fone: String(c.fone).trim(), obs: '' });
    resumo.adicionados++;
  });
  if (resumo.adicionados > 0) { salvarClientes(); renderClientes(); }
  return resumo;
}

function importarArquivoContatos(arquivo) {
  if (!arquivo) return;
  function processar(texto) {
    var ehVCard = /\.vcf$/i.test(arquivo.name || '') || texto.indexOf('VCARD') >= 0;
    var lista = ehVCard ? parseVCard(texto) : parseCSVContatos(texto);
    var r = importarContatosLista(lista);
    var msg = 'Importação concluída: ' + r.adicionados + ' contato(s) novo(s) na agenda' +
      (r.duplicados ? ', ' + r.duplicados + ' já existia(m) e não foi(ram) duplicado(s)' : '') +
      (r.semTelefone ? ', ' + r.semTelefone + ' ignorado(s) por não ter telefone' : '') + '.';
    var resumoEl = $('importResumo');
    if (resumoEl) resumoEl.textContent = msg;
    feedback('clientesFeedback', msg);
  }
  if (typeof arquivo.text === 'function') {
    arquivo.text().then(processar, function () {
      feedback('clientesFeedback', 'Não foi possível ler o arquivo de contatos.', true);
    });
  } else {
    var leitor = new FileReader();
    leitor.onload = function () { processar(String(leitor.result || '')); };
    leitor.onerror = function () { feedback('clientesFeedback', 'Não foi possível ler o arquivo de contatos.', true); };
    leitor.readAsText(arquivo);
  }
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
  /* Salvamento automático na agenda: cliente novo entra uma única vez
     (a comparação é pelo telefone — reenviar não duplica). */
  var ag = garantirClienteNaAgenda(o.cliente, o.clienteFone, '');
  abrirWhats(textoOrcamento(o), o.clienteFone);
  feedback('feedback', 'Orçamento salvo no histórico e WhatsApp aberto com a mensagem pronta. É só apertar enviar lá!' +
    (ag && ag.novo ? ' Cliente salvo na sua agenda.' : ''));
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
  $('buscaCliente').value = '';
  $('sugestoesClientes').innerHTML = '';
  $('formClienteRapido').hidden = true;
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
    var selecionada = b.getAttribute('data-aba') === nome;
    b.classList.toggle('ativa', selecionada);
    b.setAttribute('aria-selected', selecionada ? 'true' : 'false');
  });
  /* ATENÇÃO: os painéis usam a classe "ativo" (HTML e CSS: .painel.ativo).
     Alternar "ativa" aqui foi o bug que travava as abas: a classe mudava,
     mas nenhuma regra de CSS respondia a ela e a seção nunca trocava. */
  document.querySelectorAll('.painel').forEach(function (p) {
    p.classList.toggle('ativo', p.id === 'aba-' + nome);
  });
}

var iniciado = false;
function iniciar() {
  if (iniciado) return;
  iniciado = true;

  /* Abas ligadas PRIMEIRO: mesmo se alguma renderização abaixo falhar
     num navegador específico, a navegação entre abas continua viva. */
  document.querySelectorAll('.aba').forEach(function (b) {
    b.addEventListener('click', function () { trocarAba(b.getAttribute('data-aba')); });
  });

  $('btnAddItem').addEventListener('click', adicionarDoCatalogo);
  $('btnAddAvulso').addEventListener('click', adicionarAvulso);
  $('btnSalvarProduto').addEventListener('click', salvarProduto);
  $('btnCancelarEdicao').addEventListener('click', cancelarEdicaoProduto);

  /* Agenda de clientes */
  $('buscaCliente').addEventListener('input', renderSugestoesClientes);
  $('buscaCliente').addEventListener('focus', renderSugestoesClientes);
  $('btnNovoClienteRapido').addEventListener('click', abrirNovoClienteRapido);
  $('btnSalvarClienteRapido').addEventListener('click', salvarClienteRapido);
  $('btnCancelarClienteRapido').addEventListener('click', function () { $('formClienteRapido').hidden = true; });
  $('btnContatosCelularOrc').addEventListener('click', function () { pegarContatoCelular('orcamento'); });
  $('btnSalvarCliente').addEventListener('click', salvarCliente);
  $('btnCancelarEdicaoCliente').addEventListener('click', cancelarEdicaoCliente);
  $('cliBusca').addEventListener('input', renderClientes);
  $('btnContatosCelular').addEventListener('click', function () { pegarContatoCelular('clientes'); });
  $('btnImportarContatos').addEventListener('click', function () { $('arquivoContatos').click(); });
  $('arquivoContatos').addEventListener('change', function () {
    var arquivo = this.files && this.files[0];
    importarArquivoContatos(arquivo);
    this.value = '';
  });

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
  renderClientes();
  renderItens();
  renderHistorico();
}

/* Se o script for executado depois do DOMContentLoaded (cache, preview,
   injeção tardia), o listener nunca dispararia e nenhum botão funcionaria.
   Por isso verificamos o readyState em vez de depender só do evento. */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', iniciar);
} else {
  iniciar();
}
