// Rede Atípica RJ — site público (Firebase Hosting + Firestore, plano Spark)
// Sem upload de foto/arquivo. Sem cópia de avaliações do Google: a nota que vale é a da plataforma.
// Toda avaliação/indicação nova entra com status "pending" e só aparece após curadoria.
import { initializeApp } from "firebase/app";
import { getFirestore, collection, query, where, getDocs, addDoc, doc, updateDoc, deleteDoc, serverTimestamp } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";

const CURACAO_MSG = "Cada avaliação e indicação passa por curadoria antes de ser publicada.";
const OBRIGADO_AVALIACAO = "Obrigado! Sua avaliação foi enviada e passará por curadoria antes de aparecer no guia.";
const OBRIGADO_INDICACAO = "Obrigado! Sua indicação foi enviada e passará por curadoria antes de aparecer no guia.";

const CATEGORIAS = { clinicas: "Clínicas", escolas: "Escolas inclusivas", terapeutas: "Terapeutas", medicacao: "Medicação", lazer: "Lazer", direitos: "Direitos", servicos: "Serviços" };
const ATENDIMENTO = { sus: "Público (SUS)", particular: "Particular", plano: "Plano de saúde", sus_particular: "Público e particular", plano_particular: "Plano de saúde e particular" };
const atendimentoTexto = l => [ATENDIMENTO[l.atendimento] || "", l.planosSaude ? `Planos: ${l.planosSaude}` : ""].filter(Boolean).join(" · ");
const ESPECIALIDADES = [
  ["psicologia", "Psicologia"], ["fonoaudiologia", "Fonoaudiologia"], ["neuropediatria", "Neuropediatria"],
  ["psicopedagogia", "Psicopedagogia"], ["nutricao", "Nutrição"], ["psicomotricidade", "Psicomotricidade"],
  ["terapia_ocupacional", "Terapia ocupacional"], ["aba", "ABA"], ["assistente_terapeutico", "Assistente Terapêutico"], ["pediatria", "Pediatria"],
  ["otorrino", "Otorrino"], ["dentista", "Dentista/Odontopediatria"], ["oftalmologia", "Oftalmologia"],
];
const ESP_LABEL = Object.fromEntries(ESPECIALIDADES);

// Conteúdo informativo (não é consultoria jurídica/médica/escolar). Valores e prazos mudam:
// confira sempre no portal oficial indicado. Links verificados em 08/12/2026:
// Vale Social: valesocial.rj.gov.br | CIPTEA (capital): minhasaude.rio
// Mediador/PEI: não há um único portal oficial — procurar a escola e a secretaria municipal de educação.
// CIPTEA: não há portal estadual único verificado nem distribuição gratuita confirmada do cordão de girassol no RJ.
const DIREITOS = [
  { titulo: "Vale Social RJ (Gratuidade no Transporte)", base: "Lei Estadual nº 4.510/2005 e Decreto Estadual nº 45.820/2016.",
    resumo: "Gratuidade no transporte público estadual (ônibus intermunicipal, metrô, trem e barca) para pessoas com deficiência e pessoas em tratamento contínuo de doença crônica, quando a interrupção do tratamento possa representar risco à saúde. Pode incluir acompanhante, conforme o laudo.",
    passos: ["Pegue o formulário do Vale Social no site oficial ou num posto de cadastramento (Fundação Leão XIII, Rio Poupa Tempo e prefeituras conveniadas).", "Peça ao médico que preencha o verso do formulário (laudo) e junte os documentos abaixo.", "Entregue tudo num posto de cadastramento do seu município e guarde o protocolo.", "Acompanhe o pedido no site do Vale Social. O pedido não é feito só pela internet."],
    docs: ["Formulário do Vale Social com o verso preenchido pelo médico", "RG e CPF (e documento do responsável, se menor de idade)", "Comprovante de residência", "Foto 3×4", "Laudo médico com tipo e grau da deficiência e necessidade de acompanhante, quando for o caso"],
    link: { texto: "Site oficial do Vale Social RJ", url: "https://www.valesocial.rj.gov.br/index.php/pagina/faq" } },
  { titulo: "BPC / LOAS", base: "Lei nº 8.742/1993 (LOAS), art. 20. O autismo é considerado deficiência para todos os efeitos (Lei nº 12.764/2012).",
    resumo: "Benefício assistencial de 1 salário mínimo por mês, pago pelo INSS, para pessoa com deficiência de baixa renda. Não é aposentadoria e não exige contribuição ao INSS. Exige deficiência com impedimento de longo prazo e renda familiar por pessoa dentro do limite legal (em geral, até 1/4 do salário mínimo — confira o valor vigente).",
    passos: ["Faça ou atualize o Cadastro Único (CadÚnico) no CRAS mais próximo.", "Junte laudo médico com diagnóstico de TEA, CID, nível de suporte e limitações no dia a dia, e os comprovantes de renda de todos que moram na casa.", "Faça o pedido no Meu INSS (benefício assistencial à pessoa com deficiência) ou agende pelo telefone 135.", "Compareça à perícia médica e à avaliação social do INSS e acompanhe o pedido no Meu INSS."],
    docs: ["RG, CPF ou certidão de nascimento; CPF de todos os moradores da casa", "Comprovante de residência", "Número do CadÚnico (NIS) atualizado", "Laudo médico detalhado com CID e nível de suporte", "Comprovantes de renda de todos os moradores"],
    link: null, linkTexto: "Portal oficial: Meu INSS (meu.inss.gov.br) ou telefone 135 — confira o serviço vigente no site do INSS." },
  { titulo: "Mediador Escolar & PEI Gratuito", base: "Lei nº 12.764/2012, art. 3º, § 1º (direito a acompanhante especializado quando comprovada a necessidade); Lei Brasileira de Inclusão, art. 28, § 1º (o custo do mediador não pode ser cobrado da família).",
    resumo: "A escola deve garantir apoio especializado e um Plano Educacional Individualizado (PEI) quando a necessidade for comprovada. Não há um único portal oficial para pedir — o caminho é a própria escola e a secretaria de educação do município.",
    passos: ["Peça por escrito à escola o PEI e a avaliação da necessidade de mediador/acompanhante especializado.", "Leve laudo e relatórios dos profissionais que acompanham a criança.", "Se a escola não responder, procure a secretaria municipal de educação (ou a secretaria estadual, no caso de escola estadual) e registre o pedido.", "Guarde todos os protocolos. Em caso de negativa, procure a Defensoria Pública ou um advogado."],
    docs: ["Laudo médico com CID", "Relatórios de terapeutas e da escola", "Pedido por escrito com protocolo"],
    link: null, linkTexto: "Sem portal único oficial: procure a escola e a secretaria municipal de educação do seu município." },
  { titulo: "Isenção de IPVA, IPI e ICMS (Veículo PCD)", base: "Lei Federal nº 8.989/1995 (IPI); Convênio ICMS 38/2012 e normas da SEFAZ-RJ (ICMS); legislação estadual do RJ (IPVA).",
    resumo: "Pessoa com deficiência, incluindo pessoa com TEA, pode ter isenção na compra de veículo novo: IPI (federal), ICMS (estadual) e IPVA (estadual). Há tetos de valor e prazos mínimos para revenda — os valores mudam, confira no órgão responsável antes de comprar.",
    passos: ["Obtenha o laudo de perícia médica conforme o tipo de deficiência (para autismo, laudo conjunto de médico e psicólogo, conforme a norma vigente).", "Solicite a isenção de IPI na Receita Federal, pelo sistema próprio (SISEN), com a conta Gov.br.", "Com a isenção de IPI, solicite a isenção de ICMS na SEFAZ-RJ.", "Solicite a isenção de IPVA junto à SEFAZ-RJ/Detran-RJ e registre o veículo em nome da pessoa com deficiência."],
    docs: ["Laudo de perícia médica", "RG, CPF e comprovante de residência", "CNH especial, quando for o caso", "Documentos do veículo e da concessionária"],
    link: null, linkTexto: "Órgãos oficiais: Receita Federal (IPI) e SEFAZ-RJ (ICMS e IPVA) — confira os tetos e formulários vigentes nos sites oficiais." },
  { titulo: "Terapias Ilimitadas pelo Plano de Saúde", base: "Resolução Normativa ANS nº 539/2022 (método prescrito) e RN ANS nº 541/2022 (fim do limite de sessões).",
    resumo: "O plano de saúde não pode limitar o número de sessões das terapias prescritas para TEA (como ABA, fonoaudiologia, terapia ocupacional e psicologia) nem impor um único método: vale o método prescrito pelo profissional que acompanha a pessoa. Se o plano negar, a negativa deve ser por escrito.",
    passos: ["Peça ao profissional que prescreveu a terapia um relatório com o método, a frequência e a justificativa.", "Solicite a cobertura ao plano por escrito (protocolo, app ou ouvidoria).", "Se negarem, peça a negativa por escrito e com o motivo.", "Reclame na ANS e, se persistir, procure a Defensoria Pública ou um advogado."],
    docs: ["Relatório/prescrição do profissional com método e frequência", "Carteirinha do plano e comprovante de pagamento", "Negativa por escrito do plano, com protocolo"],
    link: null, linkTexto: "Órgão oficial: ANS (Agência Nacional de Saúde Suplementar) — confira as resoluções vigentes no site da ANS." },
  { titulo: "CIPTEA RJ & Cordão de Girassol", base: "Lei Federal nº 13.977/2020 (Lei Romeo Mion) e Lei Estadual RJ nº 8.879/2020.",
    resumo: "A CIPTEA é a carteira de identificação da pessoa com TEA, gratuita, que facilita a identificação e o acesso prioritário a serviços. Na cidade do Rio de Janeiro, o pedido é feito pelo portal MinhaSaúde.Rio. Não há portal estadual único verificado, nem distribuição gratuita confirmada do cordão de girassol em todo o RJ — confira no seu município.",
    passos: ["Na cidade do Rio: entre no MinhaSaúde.Rio e busque a Carteira do Espectro Autista.", "Preencha o formulário e anexe foto 3×4, RG, comprovante de residência e laudo específico de TEA (CID F84).", "Acompanhe a análise no portal (prazo informado no site). Baixe e imprima a carteira quando aprovada.", "Fora da capital, procure a secretaria municipal de saúde do seu município para saber o canal de pedido."],
    docs: ["Foto 3×4 recente", "RG", "Comprovante de residência", "Laudo específico de TEA com CID F84"],
    link: { texto: "MinhaSaúde.Rio — canal verificado da capital", url: "https://minhasaude.rio/" } },
  { titulo: "Carteira da Mãe Atípica", base: "Lei Estadual nº 11.186/2026 (14 de maio de 2026); Portaria Detran-RJ nº 7.213/2026.",
    resumo: "Documento gratuito do Detran-RJ que identifica a mãe, o pai ou o responsável legal que é o cuidador principal de pessoa com deficiência, transtorno do neurodesenvolvimento ou doença rara. Serve para comprovar a condição de cuidador e ter atendimento prioritário, inclusive quando estiver sem a pessoa assistida. Vale por 5 anos, em versão física e digital. Não é aposentadoria e não garante sozinha outros benefícios, como apoio psicológico ou renda emergencial.",
    passos: ["Confira se está no período certo: o pedido só pode ser feito no semestre do aniversário da pessoa assistida (janeiro a junho, ou julho a dezembro).", "Entre no portal Detran RJ Digital com a sua conta Gov.br.", "No menu Identificação Civil, escolha Cartão da Mãe Atípica e clique em Solicitar.", "Preencha os dados exatamente como estão nas identidades do cuidador e da pessoa assistida, emitidas pelo Detran-RJ.", "Escolha o posto de identificação para retirar a carteira e compareça com a sua identidade e o protocolo. O prazo de entrega é de até 12 dias úteis."],
    docs: ["Carteira de identidade do cuidador emitida pelo Detran-RJ há menos de 10 anos, com CPF", "Comprovação do vínculo como mãe, pai ou responsável legal", "Carteira de identidade da pessoa assistida emitida pelo Detran-RJ", "Cartão PcD da pessoa assistida, emitido pelo Detran-RJ"],
    link: { texto: "Detran-RJ — Cartão da Mãe Atípica", url: "https://www.detran.rj.gov.br/todos-os-servicos/servicos-dic/cartao-da-mae-atipica.html" } },
];

const cfg = window.FIREBASE_CONFIG || {};
const DEMO = !cfg.apiKey || cfg.apiKey === "PREENCHER";
const ADMIN_EMAIL = "familiaatipicarj@gmail.com";
let db = null;
let auth = null;
if (!DEMO) { try { const app = initializeApp(cfg); db = getFirestore(app); auth = getAuth(app); } catch (e) { console.error("Firebase não inicializado", e); } }

let listings = [];
let reviewsByListing = {};
let medReports = [];
let donations = [];
let stories = [];
let entrepreneurs = [];
const TIPOS_HISTORIA = { fato: "Um fato que vivemos", conquista: "Uma conquista", barreira: "Uma barreira que vencemos" };
const CATEGORIAS_EMPREENDEDOR = { alimentacao: "Alimentação", artesanato: "Artesanato", beleza: "Beleza e cuidado", servicos: "Serviços", roupas: "Roupas e acessórios", outros: "Outros" };
const CATEGORIAS_DOACAO = { brinquedos: "Brinquedos", roupas: "Roupas", livros: "Livros", materiais_sensoriais: "Materiais sensoriais", equipamentos: "Equipamentos", outros: "Outros" };
let state = { busca: "", categoria: "", bairro: "", especialidade: "", indicarEspecialidade: "", detalheId: null, nota: 0, medBusca: "", doaBusca: "", doaTipo: "", doaCategoria: "", hisBusca: "", hisTipo: "", empBusca: "", empCategoria: "" };

// ---------- dados ----------
async function lerAprovados(nome) {
  try {
    const s = await getDocs(query(collection(db, nome), where("status", "==", "approved")));
    return s.docs.map(doc => ({ firestoreId: doc.id, ...doc.data() }));
  } catch (e) { console.error("Falha ao ler " + nome, e); return []; }
}

async function carregar() {
  if (DEMO) {
    const r = await fetch("data/listings.json");
    const d = await r.json();
    listings = d.listings.filter(l => l.status === "approved");
    document.getElementById("modo").textContent = "Modo demonstração: configuração do Firebase ainda não preenchida (ver config.js). Os lugares acima são os 22 reais; envios feitos aqui ficam só neste navegador e não vão para o banco.";
  } else {
    const snap = await getDocs(query(collection(db, "listings"), where("status", "==", "approved")));
    listings = snap.docs.map(doc => { const d = doc.data(); return { firestoreId: doc.id, ...d, id: d.id ?? idEstavel(doc.id) }; }).sort((a, b) => a.id - b.id);
    reviewsByListing = {};
    (await lerAprovados("reviews")).forEach(r => { (reviewsByListing[r.listingId] ||= []).push(r); });
    medReports = await lerAprovados("medication_reports");
    donations = await lerAprovados("donations");
    stories = await lerAprovados("stories");
    entrepreneurs = await lerAprovados("entrepreneurs");
  }
  montarBairros(); montarChips(); montarIndicarChips(); renderizarDireitos(); renderizarMedicacao(); renderizarDoacoes(); renderizarHistorias(); renderizarEmpreendedores(); renderizar();
}

function media(id) {
  const rs = reviewsByListing[id] || [];
  if (!rs.length) return null;
  return rs.reduce((s, r) => s + r.rating, 0) / rs.length;
}
function totalAvaliacoes(id) { return (reviewsByListing[id] || []).length; }

// ---------- render: guia ----------
function montarBairros() {
  const sel = document.getElementById("filtro-bairro");
  [...new Set(listings.map(l => l.neighborhood).filter(Boolean))].sort().forEach(b => {
    const o = document.createElement("option"); o.value = b; o.textContent = b; sel.appendChild(o);
  });
}
function montarChips() {
  const box = document.getElementById("chips");
  ESPECIALIDADES.forEach(([v, label]) => {
    const b = document.createElement("button");
    b.className = "chip"; b.textContent = label; b.dataset.valor = v;
    b.onclick = () => { state.especialidade = state.especialidade === v ? "" : v; renderizar(); };
    box.appendChild(b);
  });
}
function montarIndicarChips() {
  const box = document.getElementById("indicar-chips");
  ESPECIALIDADES.forEach(([v, label]) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = label; b.dataset.valor = v;
    b.onclick = () => { b.classList.toggle("selecionado"); };
    box.appendChild(b);
  });
}
function filtrados() {
  const q = state.busca.trim().toLowerCase();
  return listings.filter(l =>
    (!state.categoria || l.category === state.categoria) &&
    (!state.bairro || l.neighborhood === state.bairro) &&
    (!state.especialidade || (l.specialties || []).includes(state.especialidade)) &&
    (!q || [l.name, l.description, l.neighborhood, l.address].join(" ").toLowerCase().includes(q)));
}
function renderizar() {
  document.querySelectorAll("#chips .chip").forEach(c => c.classList.toggle("selecionado", c.dataset.valor === state.especialidade));
  const lista = filtrados();
  const ctx = document.getElementById("contextual");
  if (state.especialidade) {
    const label = ESP_LABEL[state.especialidade];
    ctx.hidden = false;
    ctx.innerHTML = `<h3>Conhece um bom ${label.toLowerCase()}?</h3><p>Indique um lugar que sua família usa e confia.</p><button class="btn" id="btn-contextual">Indicar ${label}</button>`;
    document.getElementById("btn-contextual").onclick = () => abrirIndicar(state.especialidade);
  } else ctx.hidden = true;
  const box = document.getElementById("lista"); box.innerHTML = "";
  lista.forEach(l => {
    const m = media(l.id); const n = totalAvaliacoes(l.id);
    const wa = l.whatsapp ? waLink(l.whatsapp, "Olá, vim pela indicação da Rede Atípica RJ e gostaria de mais informações.") : "";
    const card = document.createElement("article"); card.className = "cartao"; card.tabIndex = 0;
    card.innerHTML = `<h3>${esc(l.name)}</h3>
      <p class="meta">${esc(CATEGORIAS[l.category] || l.category)} · ${esc(l.neighborhood || "")} ${l.city ? "· " + esc(l.city) : ""}</p>
      ${atendimentoTexto(l) ? `<p class="meta">🏥 ${esc(atendimentoTexto(l))}</p>` : ""}
      <p>${esc(l.description || "")}</p>
      ${l.address ? `<p class="meta">📍 ${esc(l.address)}</p>` : ""}
      ${(wa || l.website) ? `<div class="acoes">${wa ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener">${rotuloSite(l)}</a>` : ""}</div>` : ""}
      <p>${(l.specialties || []).map(s => `<span class="etiqueta">${esc(ESP_LABEL[s] || s)}</span>`).join("")}</p>
      <p>${m ? `★ ${m.toFixed(1)} · ${n} avaliação(ões) da comunidade` : `<span class="sem-avaliacao">Sem avaliações ainda — seja a primeira família a avaliar</span>`}</p>`;
    card.onclick = () => abrirDetalhe(l.id);
    card.querySelector(".acoes")?.addEventListener("click", e => e.stopPropagation());
    card.onkeydown = e => { if (e.key === "Enter") abrirDetalhe(l.id); };
    box.appendChild(card);
  });
  const vazio = document.getElementById("vazio");
  if (!lista.length) {
    vazio.hidden = false;
    vazio.innerHTML = state.especialidade
      ? `Nenhum lugar de <strong>${esc(ESP_LABEL[state.especialidade])}</strong> com esses filtros ainda. <button class="btn" id="btn-vazio">Indicar um(a) ${esc(ESP_LABEL[state.especialidade])}</button>`
      : "Nenhum lugar com esses filtros ainda. Que tal indicar um?";
    const bv = document.getElementById("btn-vazio");
    if (bv) bv.onclick = () => abrirIndicar(state.especialidade);
  } else vazio.hidden = true;
}

// ---------- direitos ----------
function renderizarDireitos() {
  const box = document.getElementById("direitos");
  DIREITOS.forEach(d => {
    const det = document.createElement("details"); det.className = "direito";
    det.innerHTML = `<summary>${esc(d.titulo)}</summary>
      <p><strong>Base legal:</strong> ${esc(d.base)}</p><p>${esc(d.resumo)}</p>
      <h4>Passo a passo</h4><ol>${d.passos.map(p => `<li>${esc(p)}</li>`).join("")}</ol>
      <h4>Documentos</h4><ul>${d.docs.map(x => `<li>${esc(x)}</li>`).join("")}</ul>
      <p>${d.link ? `<a href="${d.link.url}" target="_blank" rel="noopener">${esc(d.link.texto)} ↗</a>` : esc(d.linkTexto)}</p>`;
    box.appendChild(det);
  });
}

// ---------- medicação ----------
function renderizarMedicacao() {
  const q = (state.medBusca || "").trim().toLowerCase();
  const lista = medReports.filter(r =>
    !q || [r.placeName, r.neighborhood, r.city, r.medicinePurpose, r.useExperience, r.reactionExperience, r.placeExperience].join(" ").toLowerCase().includes(q));
  document.getElementById("contador-medicacao").textContent = `Relatos aprovados: ${medReports.length} · Todos passaram por curadoria.`;
  const box = document.getElementById("lista-medicacao"); box.innerHTML = "";
  lista.forEach(r => {
    const card = document.createElement("article"); card.className = "cartao"; card.style.cursor = "default";
    card.innerHTML = `<h3>${esc(r.placeName)}</h3>
      <p class="meta">${r.acquisitionType === "gratuito" ? "Pegou gratuito" : "Comprou"}${r.priceText ? ` · ${esc(r.priceText)}` : ""} · ${esc(r.neighborhood || "")} ${r.city ? "· " + esc(r.city) : ""}</p>
      ${r.medicinePurpose ? `<p><strong>Para que é:</strong> ${esc(r.medicinePurpose)}</p>` : ""}
      ${r.placeExperience ? `<p><strong>Experiência no lugar:</strong> ${esc(r.placeExperience)}</p>` : ""}
      ${r.useExperience ? `<p><strong>Experiência com o uso:</strong> ${esc(r.useExperience)}</p>` : ""}
      ${r.reactionExperience ? `<p><strong>Reação observada:</strong> ${esc(r.reactionExperience)}</p>` : ""}
      <p class="meta">Relato de ${esc(r.authorName || "Família")}</p>`;
    box.appendChild(card);
  });
  document.getElementById("vazio-medicacao").hidden = lista.length > 0;
}

// ---------- doações ----------
function renderizarDoacoes() {
  const q = (state.doaBusca || "").trim().toLowerCase();
  const lista = donations.filter(d =>
    (!state.doaTipo || d.kind === state.doaTipo) &&
    (!state.doaCategoria || d.itemCategory === state.doaCategoria) &&
    (!q || [d.title, d.description, d.neighborhood, d.city].join(" ").toLowerCase().includes(q)));
  document.getElementById("contador-doacoes").textContent = `Anúncios aprovados: ${donations.length} · Tudo gratuito, com curadoria.`;
  const box = document.getElementById("lista-doacoes"); box.innerHTML = "";
  lista.forEach(d => {
    const wa = waLink(d.whatsapp);
    const card = document.createElement("article"); card.className = "cartao"; card.style.cursor = "default";
    card.innerHTML = `<h3>${esc(d.title)}</h3>
      <p class="meta">${d.kind === "busca" ? "Procurando" : "Doando"} · ${esc(CATEGORIAS_DOACAO[d.itemCategory] || d.itemCategory)} · ${esc(d.neighborhood || "")} ${d.city ? "· " + esc(d.city) : ""}</p>
      ${d.description ? `<p>${esc(d.description)}</p>` : ""}
      ${d.conditionText ? `<p class="meta">Estado: ${esc(d.conditionText)}</p>` : ""}
      <p class="meta">Contato: ${esc(d.contactName || "")}</p>
      ${wa ? `<div class="acoes"><a href="${wa}" target="_blank" rel="noopener">Falar no WhatsApp</a></div>` : ""}`;
    box.appendChild(card);
  });
  document.getElementById("vazio-doacoes").hidden = lista.length > 0;
}

// ---------- histórias ----------
function renderizarHistorias() {
  const q = (state.hisBusca || "").trim().toLowerCase();
  const lista = stories.filter(s =>
    (!state.hisTipo || s.kind === state.hisTipo) &&
    (!q || [s.story, s.authorName].join(" ").toLowerCase().includes(q)));
  document.getElementById("contador-historias").textContent = `Histórias aprovadas: ${stories.length} · Todas passaram por curadoria.`;
  const box = document.getElementById("lista-historias"); box.innerHTML = "";
  lista.forEach(s => {
    const card = document.createElement("article"); card.className = "cartao"; card.style.cursor = "default";
    card.innerHTML = `<p class="meta">${esc(TIPOS_HISTORIA[s.kind] || s.kind)}</p>
      <p>${esc(s.story)}</p>
      <p class="meta">História de ${esc(s.authorName || "Família")}</p>`;
    box.appendChild(card);
  });
  document.getElementById("vazio-historias").hidden = lista.length > 0;
}

// ---------- empreendedores ----------
function renderizarEmpreendedores() {
  const q = (state.empBusca || "").trim().toLowerCase();
  const lista = entrepreneurs.filter(n =>
    (!state.empCategoria || n.categoria === state.empCategoria) &&
    (!q || [n.nome, n.descricao, n.bairro, n.authorName].join(" ").toLowerCase().includes(q)));
  document.getElementById("contador-empreendedores").textContent = `Negócios aprovados: ${entrepreneurs.length} · Todos passaram por curadoria.`;
  const box = document.getElementById("lista-empreendedores"); box.innerHTML = "";
  lista.forEach(n => {
    const wa = waLink(n.whatsapp, "Olá, vi o seu trabalho na Rede Atípica RJ e gostaria de mais informações.");
    const insta = (n.instagram || "").replace(/^@/, "");
    const card = document.createElement("article"); card.className = "cartao"; card.style.cursor = "default";
    card.innerHTML = `<h3>${esc(n.nome)}</h3>
      <p class="meta">${esc(CATEGORIAS_EMPREENDEDOR[n.categoria] || n.categoria)}${n.bairro ? " · " + esc(n.bairro) : ""}</p>
      <p>${esc(n.descricao)}</p>
      <div class="acoes">
        ${wa ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
        ${insta ? `<a href="https://instagram.com/${esc(insta)}" target="_blank" rel="noopener">Instagram ↗</a>` : ""}
      </div>
      <p class="meta">De ${esc(n.authorName || "Família")}</p>`;
    box.appendChild(card);
  });
  document.getElementById("vazio-empreendedores").hidden = lista.length > 0;
}

// ---------- detalhe + avaliação ----------
function idEstavel(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 2147483647; }
function rotuloSite(l) { return (l.website || "").includes("instagram.com") ? "Instagram ↗" : "Site oficial ↗"; }
// wa.me exige o número em formato internacional. Os números salvos têm só DDD,
// então acrescenta o 55 quando ainda não está lá.
function waLink(numero, texto) {
  const dig = String(numero || "").replace(/\D/g, "");
  if (!dig) return "";
  const intl = dig.startsWith("55") ? dig : "55" + dig;
  return "https://wa.me/" + intl + (texto ? "?text=" + encodeURIComponent(texto) : "");
}
function mapsUrl(l) { return l.googleMapsUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([l.name, l.address, l.neighborhood, l.city].filter(Boolean).join(" ")); }
function abrirDetalhe(id) {
  state.detalheId = id; state.nota = 0;
  const l = listings.find(x => x.id === id); if (!l) return;
  mostrarAba(null);
  document.getElementById("detalhe").classList.add("ativo");
  document.getElementById("detalhe").hidden = false;
  const m = media(id); const rs = reviewsByListing[id] || [];
  const wa = l.whatsapp ? waLink(l.whatsapp, "Olá, vim pela indicação da Rede Atípica RJ e gostaria de mais informações.") : "";
  document.getElementById("detalhe-conteudo").innerHTML = `
    <h2>${esc(l.name)}</h2>
    <p class="meta">${esc(CATEGORIAS[l.category] || l.category)} · ${esc(l.neighborhood || "")} · ${esc(l.city || "")}</p>
    ${atendimentoTexto(l) ? `<p>🏥 <strong>Atendimento:</strong> ${esc(atendimentoTexto(l))}</p>` : ""}
    <p>${esc(l.description || "")}</p>
    ${l.address ? `<p>📍 <a href="${esc(mapsUrl(l))}" target="_blank" rel="noopener">${esc(l.address)}</a></p>` : ""}
    <p>${(l.specialties || []).map(s => `<span class="etiqueta">${esc(ESP_LABEL[s] || s)}</span>`).join("")}</p>
    <div class="acoes">
      ${wa ? `<a href="${wa}" target="_blank" rel="noopener">WhatsApp</a>` : ""}
      ${l.phone ? `<a href="tel:${esc(l.phone)}">Ligar</a>` : ""}
      <a href="${esc(mapsUrl(l))}" target="_blank" rel="noopener">Ver no Google Maps ↗</a>
      ${l.website ? `<a href="${esc(l.website)}" target="_blank" rel="noopener">${rotuloSite(l)}</a>` : ""}
    </div>
    <p>${m ? `★ ${m.toFixed(1)} · ${rs.length} avaliação(ões) da comunidade` : `<span class="sem-avaliacao">Sem avaliações ainda</span>`} — a nota que vale é a das avaliações feitas aqui na plataforma. Para ver as avaliações do Google, use o link do Google Maps.</p>
    <div class="curadoria">🔎 <strong>${CURACAO_MSG}</strong></div>
    <h3>Avalie este lugar</h3>
    <p>Seja a primeira família a avaliar — ou conte como foi a sua experiência.</p>
    <div class="estrelas" id="estrelas">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-n="${n}" aria-label="${n} estrelas">☆</button>`).join("")}</div>
    <form id="form-avaliar">
      <label>Seu primeiro nome ou apelido (opcional) <input name="authorName" maxlength="40" placeholder="Ex.: Ana"></label>
      <label>Comentário (opcional, até 500 caracteres) <textarea name="comment" maxlength="500" rows="3" placeholder="Como foi o atendimento? O que sua família achou?"></textarea></label>
      <p class="curadoria">${CURACAO_MSG} Não inclua nome, foto, idade, escola ou diagnóstico de nenhuma criança.</p>
      <button class="btn" type="submit">Enviar avaliação</button>
      <p class="sucesso" id="avaliar-sucesso" hidden>${OBRIGADO_AVALIACAO}</p>
    </form>
    <h3>Avaliações recentes das famílias</h3>
    <div id="avaliacoes">${rs.length ? rs.map(r => `<div class="avaliacao"><p>★ ${r.rating} · ${esc(r.authorName || "Família")}</p><p>${esc(r.comment || "")}</p></div>`).join("") : "<p>Nenhuma avaliação publicada ainda. Seja a primeira família a avaliar — sua avaliação passa por curadoria antes de aparecer aqui.</p>"}</div>`;
  document.querySelectorAll("#estrelas button").forEach(b => b.onclick = () => {
    state.nota = +b.dataset.n;
    document.querySelectorAll("#estrelas button").forEach(x => { x.textContent = +x.dataset.n <= state.nota ? "★" : "☆"; x.classList.toggle("ativa", +x.dataset.n <= state.nota); });
  });
  document.getElementById("form-avaliar").onsubmit = async e => {
    e.preventDefault();
    if (!state.nota) { alert("Escolha de 1 a 5 estrelas para avaliar."); return; }
    const fd = new FormData(e.target);
    const review = { listingId: id, rating: state.nota, comment: (fd.get("comment") || "").toString().slice(0, 500), authorName: (fd.get("authorName") || "").toString().slice(0, 40), status: "pending", createdAt: new Date().toISOString() };
    if (DEMO) {
      const pend = JSON.parse(localStorage.getItem("redeatipica-pending-reviews") || "[]");
      pend.push(review); localStorage.setItem("redeatipica-pending-reviews", JSON.stringify(pend));
    } else {
      await addDoc(collection(db, "reviews"), { ...review, createdAt: serverTimestamp() });
    }
    document.getElementById("avaliar-sucesso").hidden = false; e.target.reset(); state.nota = 0;
  };
  document.getElementById("detalhe").scrollIntoView();
}

// ---------- abas / indicar / profissionais ----------
function mostrarAba(nome) {
  document.querySelectorAll(".painel").forEach(p => p.classList.remove("ativo"));
  document.querySelectorAll(".aba").forEach(b => b.classList.toggle("ativa", b.dataset.aba === nome));
  if (nome) { document.getElementById("aba-" + nome).classList.add("ativo"); document.getElementById("detalhe").hidden = true; }
}
function abrirIndicar(esp) {
  state.indicarEspecialidade = esp || "";
  const selo = document.getElementById("selo-especialidade");
  if (esp) {
    selo.hidden = false;
    selo.innerHTML = `Indicando para: <strong>${esc(ESP_LABEL[esp])}</strong> <button type="button" class="linklike" id="trocar-esp">Trocar especialidade</button>`;
    document.getElementById("indicar-categoria").value = ["psicologia", "fonoaudiologia", "neuropediatria", "psicopedagogia", "nutricao", "psicomotricidade", "terapia_ocupacional", "aba", "assistente_terapeutico", "pediatria", "otorrino", "dentista", "oftalmologia"].includes(esp) ? "terapeutas" : "clinicas";
    document.querySelectorAll("#indicar-chips .chip").forEach(c => c.classList.toggle("selecionado", c.dataset.valor === esp));
    document.getElementById("trocar-esp").onclick = () => { state.indicarEspecialidade = ""; selo.hidden = true; document.querySelectorAll("#indicar-chips .chip").forEach(c => c.classList.remove("selecionado")); };
  } else { selo.hidden = true; }
  mostrarAba("indicar");
}

document.querySelectorAll(".aba").forEach(b => b.onclick = () => mostrarAba(b.dataset.aba));
document.querySelectorAll("[data-ir]").forEach(b => b.onclick = () => mostrarAba(b.dataset.ir));
document.querySelectorAll("[data-ir-direitos]").forEach(b => b.onclick = () => { state.categoria = "direitos"; state.especialidade = ""; document.getElementById("filtro-categoria").value = "direitos"; mostrarAba("guia"); renderizar(); });
document.getElementById("voltar").onclick = () => { document.getElementById("detalhe").hidden = true; mostrarAba("guia"); };
document.getElementById("busca").oninput = e => { state.busca = e.target.value; renderizar(); };
document.getElementById("filtro-categoria").onchange = e => { state.categoria = e.target.value; renderizar(); };
document.getElementById("filtro-bairro").onchange = e => { state.bairro = e.target.value; renderizar(); };
document.getElementById("busca-medicacao").oninput = e => { state.medBusca = e.target.value; renderizarMedicacao(); };
document.getElementById("busca-doacoes").oninput = e => { state.doaBusca = e.target.value; renderizarDoacoes(); };
document.getElementById("filtro-doacao-tipo").onchange = e => { state.doaTipo = e.target.value; renderizarDoacoes(); };
document.getElementById("filtro-doacao-categoria").onchange = e => { state.doaCategoria = e.target.value; renderizarDoacoes(); };
document.getElementById("busca-historias").oninput = e => { state.hisBusca = e.target.value; renderizarHistorias(); };
document.getElementById("filtro-historia-tipo").onchange = e => { state.hisTipo = e.target.value; renderizarHistorias(); };
document.getElementById("busca-empreendedores").oninput = e => { state.empBusca = e.target.value; renderizarEmpreendedores(); };
document.getElementById("filtro-empreendedor-categoria").onchange = e => { state.empCategoria = e.target.value; renderizarEmpreendedores(); };

document.getElementById("form-medicacao").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const report = { placeName: fd.get("placeName"), acquisitionType: fd.get("acquisitionType"), priceText: (fd.get("priceText") || "").toString().slice(0, 80), neighborhood: (fd.get("neighborhood") || "").toString().slice(0, 80), city: (fd.get("city") || "Rio de Janeiro").toString().slice(0, 80), placeExperience: (fd.get("placeExperience") || "").toString().slice(0, 800), medicinePurpose: (fd.get("medicinePurpose") || "").toString().slice(0, 300), useExperience: (fd.get("useExperience") || "").toString().slice(0, 800), reactionExperience: (fd.get("reactionExperience") || "").toString().slice(0, 800), authorName: fd.get("authorName"), status: "pending", createdAt: new Date().toISOString() };
  if (DEMO) {
    const pend = JSON.parse(localStorage.getItem("redeatipica-pending-medication") || "[]");
    pend.push(report); localStorage.setItem("redeatipica-pending-medication", JSON.stringify(pend));
  } else {
    await addDoc(collection(db, "medication_reports"), { ...report, createdAt: serverTimestamp() });
  }
  document.getElementById("medicacao-sucesso").hidden = false; e.target.reset();
  document.querySelector('#form-medicacao [name="city"]').value = "Rio de Janeiro";
};
document.getElementById("form-doacao").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const donation = { kind: fd.get("kind"), itemCategory: fd.get("itemCategory"), title: fd.get("title"), description: (fd.get("description") || "").toString().slice(0, 600), conditionText: (fd.get("conditionText") || "").toString().slice(0, 120), neighborhood: (fd.get("neighborhood") || "").toString().slice(0, 80), city: (fd.get("city") || "Rio de Janeiro").toString().slice(0, 80), contactName: fd.get("contactName"), whatsapp: (fd.get("whatsapp") || "").replace(/\D/g, ""), status: "pending", createdAt: new Date().toISOString() };
  if (DEMO) {
    const pend = JSON.parse(localStorage.getItem("redeatipica-pending-donations") || "[]");
    pend.push(donation); localStorage.setItem("redeatipica-pending-donations", JSON.stringify(pend));
  } else {
    await addDoc(collection(db, "donations"), { ...donation, createdAt: serverTimestamp() });
  }
  document.getElementById("doacao-sucesso").hidden = false; e.target.reset();
  document.querySelector('#form-doacao [name="city"]').value = "Rio de Janeiro";
};
document.getElementById("form-historia").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const historia = { kind: fd.get("kind"), story: (fd.get("story") || "").toString().slice(0, 1000), authorName: (fd.get("authorName") || "").toString().slice(0, 80), status: "pending", createdAt: new Date().toISOString() };
  if (DEMO) {
    const pend = JSON.parse(localStorage.getItem("redeatipica-pending-historias") || "[]");
    pend.push(historia); localStorage.setItem("redeatipica-pending-historias", JSON.stringify(pend));
  } else {
    await addDoc(collection(db, "stories"), { ...historia, createdAt: serverTimestamp() });
  }
  document.getElementById("historia-sucesso").hidden = false; e.target.reset();
};
document.getElementById("form-empreendedor").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const negocio = { nome: fd.get("nome"), descricao: (fd.get("descricao") || "").toString().slice(0, 500), categoria: fd.get("categoria"), whatsapp: (fd.get("whatsapp") || "").replace(/\D/g, ""), instagram: (fd.get("instagram") || "").toString().slice(0, 80), bairro: (fd.get("bairro") || "").toString().slice(0, 80), authorName: (fd.get("authorName") || "").toString().slice(0, 80), status: "pending", createdAt: new Date().toISOString() };
  try {
    if (DEMO) {
      const pend = JSON.parse(localStorage.getItem("redeatipica-pending-empreendedores") || "[]");
      pend.push(negocio); localStorage.setItem("redeatipica-pending-empreendedores", JSON.stringify(pend));
    } else {
      await addDoc(collection(db, "entrepreneurs"), { ...negocio, createdAt: serverTimestamp() });
    }
    document.getElementById("empreendedor-erro").hidden = true;
    document.getElementById("empreendedor-sucesso").hidden = false; e.target.reset();
  } catch (err) {
    console.error(err);
    document.getElementById("empreendedor-sucesso").hidden = true;
    document.getElementById("empreendedor-erro").hidden = false;
  }
};

document.getElementById("form-indicar").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const esp = [...document.querySelectorAll("#indicar-chips .chip.selecionado")].map(c => c.dataset.valor);
  const listing = { id: Date.now(), name: fd.get("name"), category: fd.get("category"), specialties: esp, address: fd.get("address") || "", neighborhood: fd.get("neighborhood") || "", city: "Rio de Janeiro", phone: fd.get("phone") || "", whatsapp: (fd.get("whatsapp") || "").replace(/\D/g, ""), website: fd.get("website") || "", atendimento: fd.get("atendimento") || "", planosSaude: (fd.get("planosSaude") || "").toString().slice(0, 200), description: fd.get("description"), source: "familia", googlePlaceId: "", googleRating: null, avgRating: null, reviewCount: 0, featured: false, status: "pending", createdAt: new Date().toISOString() };
  if (DEMO) {
    const pend = JSON.parse(localStorage.getItem("redeatipica-pending-listings") || "[]");
    pend.push(listing); localStorage.setItem("redeatipica-pending-listings", JSON.stringify(pend));
  } else {
    await addDoc(collection(db, "listings"), { ...listing, createdAt: serverTimestamp() });
  }
  document.getElementById("indicar-sucesso").hidden = false; e.target.reset();
  document.querySelectorAll("#indicar-chips .chip").forEach(c => c.classList.remove("selecionado"));
};
document.getElementById("form-sugestao").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const sugestao = { tipo: fd.get("tipo"), mensagem: (fd.get("mensagem") || "").toString().slice(0, 800), authorName: (fd.get("authorName") || "").toString().slice(0, 80), status: "new", createdAt: new Date().toISOString() };
  if (DEMO) {
    const pend = JSON.parse(localStorage.getItem("redeatipica-pending-sugestoes") || "[]");
    pend.push(sugestao); localStorage.setItem("redeatipica-pending-sugestoes", JSON.stringify(pend));
  } else {
    await addDoc(collection(db, "suggestions"), { ...sugestao, createdAt: serverTimestamp() });
  }
  document.getElementById("sugestao-sucesso").hidden = false; e.target.reset();
};
document.getElementById("form-profissional").onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const lead = { name: fd.get("name"), businessName: fd.get("businessName"), category: fd.get("category"), phone: fd.get("phone"), email: fd.get("email"), message: fd.get("message") || "", status: "new", createdAt: new Date().toISOString() };
  if (DEMO) {
    const pend = JSON.parse(localStorage.getItem("redeatipica-pending-leads") || "[]");
    pend.push(lead); localStorage.setItem("redeatipica-pending-leads", JSON.stringify(pend));
  } else {
    await addDoc(collection(db, "professional_leads"), { ...lead, createdAt: serverTimestamp() });
  }
  document.getElementById("profissional-sucesso").hidden = false; e.target.reset();
};

function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

// ---------- moderação (área restrita, link discreto no rodapé) ----------
const MOD_GRUPOS = [
  ["listings", "Indicações de lugares", "pending"],
  ["reviews", "Avaliações", "pending"],
  ["medication_reports", "Relatos de medicação", "pending"],
  ["donations", "Doações", "pending"],
  ["stories", "Histórias", "pending"],
  ["entrepreneurs", "Empreendedores", "pending"],
  ["suggestions", "Sugestões de ideias", "new"],
  ["professional_leads", "Interesse de profissionais", "new"],
];
let modUsuario = null;

function mostrarModeracao() {
  document.querySelectorAll(".painel").forEach(p => p.classList.remove("ativo"));
  document.querySelectorAll(".aba").forEach(b => b.classList.remove("ativa"));
  const sec = document.getElementById("aba-moderacao");
  if (sec) { sec.classList.add("ativo"); document.getElementById("detalhe").hidden = true; }
  atualizarModLogin();
}

function atualizarModLogin() {
  const loginBox = document.getElementById("mod-login");
  const areaBox = document.getElementById("mod-area");
  const quem = document.getElementById("mod-quem");
  if (!loginBox || !areaBox) return;
  if (modUsuario) {
    loginBox.hidden = true; areaBox.hidden = false;
    if (quem) quem.textContent = "Logado como " + modUsuario.email;
    carregarPendentes();
  } else {
    loginBox.hidden = false; areaBox.hidden = true;
    const l = document.getElementById("mod-listas"); if (l) l.innerHTML = "";
  }
}

if (auth) onAuthStateChanged(auth, u => {
  modUsuario = (u && u.email === ADMIN_EMAIL) ? u : null;
  if (u && u.email !== ADMIN_EMAIL) signOut(auth).catch(() => {});
  const sec = document.getElementById("aba-moderacao");
  if (sec && sec.classList.contains("ativo")) atualizarModLogin();
});

const modForm = document.getElementById("form-mod-login");
if (modForm) modForm.onsubmit = async e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const erro = document.getElementById("mod-erro");
  if (erro) erro.hidden = true;
  if (!auth) { if (erro) { erro.textContent = "Login indisponível no modo demonstração."; erro.hidden = false; } return; }
  try {
    const cred = await signInWithEmailAndPassword(auth, fd.get("email"), fd.get("senha"));
    if (cred.user.email !== ADMIN_EMAIL) { await signOut(auth); throw new Error("restrito"); }
    modUsuario = cred.user; atualizarModLogin();
  } catch (err) {
    console.error(err);
    if (erro) { erro.textContent = "Não foi possível entrar. Confira o e-mail e a senha."; erro.hidden = false; }
  }
};
const modSair = document.getElementById("mod-sair");
if (modSair) modSair.onclick = async () => { if (auth) await signOut(auth); modUsuario = null; atualizarModLogin(); };
const irMod = document.getElementById("ir-moderacao");
if (irMod) irMod.onclick = mostrarModeracao;
const modVoltar = document.getElementById("mod-voltar");
if (modVoltar) modVoltar.onclick = () => mostrarAba("guia");

// Contatos conferidos em fontes oficiais em 11/12/2026 (ver CONTATOS-FALTANTES.md).
// Só preenche o que estava faltando ou errado. Não inclui o que não foi confirmado
// (telefone do Kinoplex, telefone da Luna ABA, WhatsApp/telefone da Mayara Carias).
const CONTATOS_VERIFICADOS = [
  { id: 1, address: "Rua Goethe, 75 – Botafogo, Rio de Janeiro – RJ, CEP 22281-020", neighborhood: "Botafogo", whatsapp: "21995211215" },
  { id: 3, address: "Rua Sorocaba, 240 – Botafogo, Rio de Janeiro – RJ, CEP 22271-110", neighborhood: "Botafogo", whatsapp: "2120185921", phone: "2120185921", website: "https://janosaude.com.br/" },
  { id: 19, address: "Av. dos Estados, s/nº, Campo Grande, Rio de Janeiro/RJ — CEP 23055-080", neighborhood: "Campo Grande", phone: "2123336724", website: "https://sepm.rj.gov.br/unidade/?id=85" },
  { id: 4, address: "Av. Sete de Setembro, 317, Icaraí, Niterói – RJ", whatsapp: "21988976293", phone: "21988976293" },
  { id: 5, website: "http://webapp.sme.rio.rj.gov.br/jcartela/publico/pesquisa.do?cmd=listarEscolasDaCre&idSetor=1603" },
  { id: 20, phone: "2122857546", website: "https://www.gov.br/ines" },
  { id: 21, phone: "2135145200", website: "https://www.gov.br/mast/pt-br" },
  { id: 10, whatsapp: "2136130705", phone: "2139006672", website: "https://bioparquedorio.com.br/" },
  { id: 11, website: "https://www.kinoplex.com.br/-/kinoplex-madureira" },
  { id: 9, whatsapp: "2136130705", phone: "2139006670", website: "https://www.aquariomarinhodorio.com.br/" },
  { id: 8, website: "https://www.sessaoazul.com.br/" },
  { id: 18, phone: "136" },
  { id: 7, whatsapp: "21996461001", phone: "21996461001" },
];

async function aplicarContatos() {
  const res = document.getElementById("aplicar-contatos-resultado");
  const btn = document.getElementById("aplicar-contatos");
  if (!modUsuario) { if (res) { res.hidden = false; res.textContent = "Entre como administrador para aplicar."; } return; }
  if (btn) btn.disabled = true;
  if (res) { res.hidden = false; res.textContent = "Aplicando..."; }
  let ok = 0; const falhas = [];
  for (const u of CONTATOS_VERIFICADOS) {
    try {
      const snap = await getDocs(query(collection(db, "listings"), where("id", "==", u.id)));
      if (snap.empty) { falhas.push("id " + u.id + ": lugar não encontrado"); continue; }
      const dados = {};
      ["address", "neighborhood", "city", "phone", "whatsapp", "website"].forEach(k => { if (u[k] !== undefined) dados[k] = u[k]; });
      await updateDoc(snap.docs[0].ref, dados);
      ok++;
    } catch (err) { console.error(err); falhas.push("id " + u.id + ": " + (err && err.message ? err.message : err)); }
  }
  if (btn) btn.disabled = false;
  if (res) res.textContent = "Aplicado em " + ok + " de " + CONTATOS_VERIFICADOS.length + " lugares." + (falhas.length ? " Não aplicado: " + falhas.join("; ") : " Recarregue o guia para ver os cartões atualizados.");
}
const aplicarBtn = document.getElementById("aplicar-contatos");
if (aplicarBtn) aplicarBtn.onclick = aplicarContatos;

async function carregarPendentes() {
  const box = document.getElementById("mod-listas");
  if (!box || !db) return;
  box.innerHTML = "<p>Carregando pendências…</p>";
  let total = 0;
  let html = "";
  for (const [colecao, titulo, statusAlvo] of MOD_GRUPOS) {
    let docs = [];
    try {
      const s = await getDocs(query(collection(db, colecao), where("status", "==", statusAlvo)));
      docs = s.docs.map(d => ({ firestoreId: d.id, ...d.data() }));
    } catch (e) { console.error("Falha ao ler pendentes de " + colecao, e); }
    total += docs.length;
    html += `<h3>${esc(titulo)} — ${docs.length} pendente(s)</h3>`;
    if (!docs.length) { html += `<p class="vazio">Nada pendente aqui.</p>`; continue; }
    html += docs.map(d => modItemHtml(colecao, d)).join("");
  }
  box.innerHTML = `<p class="contador">Total pendente: <strong>${total}</strong></p>` + html;
  box.querySelectorAll("[data-mod-acao]").forEach(b => b.onclick = () => modAcao(b.dataset.modColecao, b.dataset.modId, b.dataset.modAcao));
}

function modItemHtml(colecao, d) {
  const linhas = Object.entries(d).filter(([k]) => !["firestoreId", "status", "createdAt"].includes(k)).map(([k, v]) => {
    let texto = Array.isArray(v) ? v.join(", ") : String(v ?? "");
    if (colecao === "reviews" && k === "listingId") {
      const lugar = listings.find(l => l.id === v);
      texto = lugar ? `${lugar.name} (id ${v})` : `lugar id ${v}`;
    }
    return `<dt>${esc(k)}</dt><dd>${esc(texto)}</dd>`;
  }).join("");
  const quando = d.createdAt && d.createdAt.toDate ? d.createdAt.toDate().toLocaleString("pt-BR") : (d.createdAt || "");
  const ehNovo = MOD_GRUPOS.find(g => g[0] === colecao)[2] === "new";
  const botoes = ehNovo
    ? `<button class="btn" data-mod-acao="lido" data-mod-colecao="${esc(colecao)}" data-mod-id="${esc(d.firestoreId)}">Marcar como lida</button>`
    : `<button class="btn" data-mod-acao="aprovar" data-mod-colecao="${esc(colecao)}" data-mod-id="${esc(d.firestoreId)}">Aprovar</button>`;
  return `<div class="mod-item"><dl>${linhas}</dl>${quando ? `<p class="meta">Enviado em ${esc(quando)}</p>` : ""}<div class="mod-acoes">${botoes}<button class="btn recusar" data-mod-acao="recusar" data-mod-colecao="${esc(colecao)}" data-mod-id="${esc(d.firestoreId)}">Recusar / excluir</button></div></div>`;
}

async function modAcao(colecao, id, acao) {
  if (!db) return;
  try {
    const ref = doc(db, colecao, id);
    if (acao === "aprovar") await updateDoc(ref, { status: "approved" });
    else if (acao === "lido") await updateDoc(ref, { status: "lido" });
    else await deleteDoc(ref);
    carregarPendentes();
  } catch (e) { console.error(e); alert("Não foi possível concluir. Verifique se o login e as regras do banco estão certos e tente de novo."); }
}

carregar().catch(err => { console.error(err); document.getElementById("lista").innerHTML = "<p>Não foi possível carregar o guia. Verifique a conexão e recarregue a página.</p>"; });

