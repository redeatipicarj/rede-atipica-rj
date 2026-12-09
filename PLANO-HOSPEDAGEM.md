# Plano de hospedagem externa gratuita — Rede Atípica RJ

**Data:** 8 de dezembro de 2026
**Objetivo:** ter um link público para divulgar fora do Muse (bio do Instagram via Linktree) **e** manter avaliações e indicações salvas de forma compartilhada — o que uma família avalia/indica aparece para todo mundo.
**Estado atual confirmado em 2026-12-08:** plataforma no Muse (artefato fullstack, slug `rede-atipica-rj`), sem link público (`share.shared: false`, `url: null`), com **22 lugares reais verificados e 0 avaliações reais** (verificado por `listlistings` em 2026-12-08). Abas: Saúde e Terapias (12 chips de especialidade), Passo a passo sobre direitos (6 tópicos), Indicar e Para profissionais.
**Linktree existente:** https://linktr.ee/redeatipicarj — será o ponto na bio do Instagram.
**Regra de ouro:** custo zero para Rafael e para as famílias no início; monetização futura cobrando profissionais/clínicas/advogados/terapeutas/empreendedores por divulgação. Nada neste plano cria conta, pede senha, publica nada ou cobra nada — é só o plano pronto para executar.

> Fontes dos limites abaixo: páginas oficiais de preços e resumos de terceiros conferidos em outubro–dezembro de 2026 (ver seção Fontes no fim). Preços e limites mudam — reconfirmar na página oficial de cada fornecedor no dia da criação da conta, antes de qualquer cadastro.

---

## 1. Recomendação

### Opção principal: Firebase — plano Spark (gratuito)

**Por que esta, e não as outras:**

- **Custo zero real e sem susto:** o Spark **não exige cartão de crédito e nunca gera cobrança**. Quando a cota acaba, o serviço para até o próximo reset — não chega fatura. É o único da comparação com essa garantia.
- **Cabe no projeto hoje, com folga:** 22 lugares + poucas avaliações por dia cabem com muita margem nas cotas abaixo.
- **Permite uso comercial no futuro:** nada no plano Spark proíbe um guia que depois vai cobrar divulgação de profissionais (diferente do Vercel Hobby, que proíbe uso comercial — ver §2).
- **Tudo num só lugar:** hospedagem do site + banco de dados compartilhado + login (se um dia precisar) na mesma conta Google que o Rafael já usa.
- **Sem "dormir" nem expirar:** não há pausa por inatividade (diferente do Supabase, que pausa após 1 semana sem uso) nem banco que expira em 30 dias (diferente do Render).

**Como fica a arquitetura (simples, sem servidor próprio):**

```
Visitante (celular/computador)
  → abre o link público (Firebase Hosting, HTTPS grátis)
  → a página lê/escreve direto no Firestore (banco compartilhado)
  → avaliação/indicação nova entra como "pendente"
  → só aparece para o público depois de aprovada (moderação)
```

Não é preciso servidor, Docker nem função de servidor para a versão 1. O formulário de Indicar e as estrelas de avaliação falam direto com o Firestore, protegidos por **regras de segurança** (ver §5).

**Limites do plano Spark (Firebase) — conferidos em dez/2026:**

| Recurso | Limite gratuito | O que acontece se estourar |
|---|---|---|
| Firestore — armazenamento | 1 GiB | Não cabe mais dado novo até liberar espaço; não cobra |
| Firestore — leituras | 50.000 / dia | Leituras param até o dia seguinte; não cobra |
| Firestore — escritas | 20.000 / dia | Escritas param até o dia seguinte; não cobra |
| Firestore — exclusões | 20.000 / dia | Idem |
| Firestore — saída de dados | 10 GiB / mês | Para até o mês seguinte; não cobra |
| Firebase Hosting — armazenamento | 10 GB | Não publica versão nova até liberar espaço |
| Firebase Hosting — transferência | 360 MB / dia (10 GB/mês em algumas tabelas) | Site fica fora do ar até o dia seguinte; não cobra |
| Autenticação (Auth) | 50.000 usuários ativos/mês | Acima disso, cobra no Blaze — na versão 1, não usar login obrigatório para avaliar |
| Cloud Functions | **Não disponível no Spark** (só no Blaze) | Não usar funções de servidor na versão 1; moderação é feita por campo `status` + console |
| Cloud Storage (upload de fotos/arquivos) | **Desde 03/02/2026 exige Blaze (conta de faturamento), mesmo em volume mínimo** | Na versão 1, **não aceitar upload de foto/arquivo**. Usar só texto e link. Se foto for essencial um dia, reavaliar o Blaze com teto de gastos. |
| Cartão de crédito | **Não exigido** | — |
| Expira? | **Não expira** — plano gratuito permanente | — |
| Domínio próprio | Sim, com HTTPS grátis | O domínio em si custa R$ 40/ano no Registro.br (ver §4) — opcional no início |

**Quanto cabe na prática (estimativa honesta):**
cada visita ao guia lê cerca de 22 documentos de lugares + alguns de avaliações (dá para otimizar guardando a média dentro do lugar, em vez de ler todas as avaliações). Com 50.000 leituras/dia, cabem **~1.500–2.000 visitas/dia** nessa conta — muito acima do tráfego inicial de um guia que está começando no Instagram. Escritas (avaliação/indicação) de 20.000/dia estão ordens de magnitude acima do esperado (dezenas por dia, no máximo, no início). O gargalo real a vigiar é a transferência do Hosting (360 MB/dia): com uma página leve (sem foto pesada), isso dá milhares de visitas/dia.

### Alternativa: Google Cloud Run + Firestore (mesmo banco, com servidor)

**Quando usar:** só se a versão 1 precisar de algo que o Spark não faz — por exemplo, função de servidor para moderação automática, envio de e-mail, ou tarefa agendada. Também é o caminho do Guia antigo, que já era um link `.run.app` (Google Cloud Run).

**Limites do Always Free (Cloud Run, cobrança por requisição):** 2 milhões de requisições/mês, 180.000 vCPU-segundos/mês, 360.000 GiB-segundos/mês, 1 GiB de saída de internet na América do Norte. Firestore com os mesmos limites do Spark (50.000 leituras/dia etc.). Há ainda US$ 300 de crédito de boas-vindas por 90 dias para conta nova (uma única vez).

**Por que é só alternativa, não a principal:**
- **Exige conta de faturamento + cartão de crédito** (há uma retenção temporária de ~US$ 0–1 para verificação, não é cobrança). Ou seja, existe risco de cobrança se algo sair do free — é preciso configurar alerta de orçamento e, se disponível, teto de gastos.
- **Mais trabalho técnico:** precisa de imagem Docker, deploy e servidor — mais pontos de falha e mais tempo para publicar.
- Acima do free, Cloud Run cobra ~US$ 0,40 por milhão de requisições e valores por vCPU/GiB-segundo (reconfirmar na página oficial).

**Regra de decisão:** começar no Firebase Spark. Se um dia for preciso função de servidor, migrar o banco é o mesmo Firestore — não se perde os dados; só se liga o Blaze (pay-as-you-go, sem mensalidade, cobra só o que passar do free) com alerta de orçamento.

---

## 2. Comparação das opções pesquisadas (dez/2026)

| Opção | Custo zero real? | Cartão? | Expira / dorme? | Domínio próprio + HTTPS grátis? | O que acontece ao estourar | Veredito para a Rede Atípica RJ |
|---|---|---|---|---|---|---|
| **(a) Firebase Spark (Hosting + Firestore)** | Sim, permanente, **sem cobrança possível** | **Não** | Não expira, não dorme | Sim | Serviço para até o reset (dia/mês); sem fatura | ✅ **Principal** |
| **(a2) Google Cloud Run + Firestore** | Sim, Always Free mensal + US$ 300/90 dias (1ª vez) | **Sim, conta de faturamento** | Free não expira; crédito de US$ 300 expira em 90 dias | Sim (domínio próprio no Cloud Run) | Cobra o excedente (ex.: US$ 0,40/milhão de requisições) | Alternativa — usar se precisar de servidor |
| **(b) Vercel Hobby + Supabase Free** | Sim, no papel | Não (Vercel Hobby); Supabase Free não | **Supabase pausa o projeto após 1 semana sem atividade** (reativar manualmente) | Sim, nos dois | Vercel: funções param; Supabase: projeto pausado até reativar | ❌ **Não recomendado como principal** — dois motivos: (1) Vercel Hobby **proíbe uso comercial** (e o plano é monetizar cobrando profissionais — inclusive anúncios contam como comercial); o Pro custa US$ 20/mês. (2) Supabase pausa por inatividade — um guia de fim de semana parado pode acordar fora do ar. Supabase sozinho (banco Postgres, 500 MB, 50.000 usuários/mês, 5 GB de saída, 2 projetos, 1 GB de arquivos) é bom, mas o risco da pausa e a proibição comercial do Vercel matam a combinação. |
| **(c) Firebase Blaze** | Plano sem mensalidade; inclui todo o free do Spark e cobra só o excedente | **Sim** | Não expira | Sim | **Não há teto de gastos nativo** — é preciso alerta de orçamento; sem teto, um pico pode gerar cobrança | Futuro, não agora — só quando o free do Spark ficar pequeno ou for preciso Cloud Functions/Storage |
| **(d) Render Free** | Sim, US$ 0 | Não | **Banco Postgres gratuito expira 30 dias após a criação** (+14 dias de carência para migrar para pago, senão os dados são apagados). Serviço web **dorme após 15 min sem tráfego** e leva ~1 min para acordar | Sim (domínio próprio) | Sem cartão: ao passar da franquia de banda, serviços são suspensos até o mês seguinte. 750 horas de instância/mês por workspace | ❌ **Não recomendado para produção** — o banco expirar em 30 dias é inaceitável para um guia que precisa guardar avaliações; o "dormir" de 15 min faria cada primeira visita do dia esperar ~1 min |
| Netlify Free (para referência) | Sim, "para sempre" segundo a página | Não | Não dorme, mas **pausa todos os projetos quando os 300 créditos/mês acabam** | Sim | 300 créditos/mês: 15 por deploy de produção, 20 por GB de banda — ~20 deploys/mês antes da banda; ao acabar, tudo pausa até renovar | Não é o banco (só hospeda a página); como hospedagem da página até serviria, mas o Firebase já inclui hospedagem + banco juntos |
| Cloudflare Pages (para referência) | Sim, o mais generoso para página estática: requisições a arquivos estáticos ilimitadas, 500 builds/mês | Não | Não dorme | Sim, até 100 domínios/projeto | Funções (Workers) param após 100.000 requisições/dia | Bom para a página, mas não é o banco — precisaria de outro banco junto; o Firebase resolve os dois juntos |

**Conclusão da comparação:** para um guia comunitário pequeno, sem equipe técnica e com monetização futura, o que mais pesa não é o tamanho da cota — é (1) não poder gerar cobrança por acidente, (2) não dormir/expirar, e (3) não proibir uso comercial no plano gratuito. Só o Firebase Spark cumpre os três ao mesmo tempo. O Cloud Run cumpre (2) e (3), mas falha em (1) porque exige cartão.

---

## 3. O que o Rafael precisa ter em mãos / decidir (antes de executar)

Nada aqui é senha — **não enviar senha a ninguém, nem por chat**. O Rafael cria as contas ele mesmo (ou acompanha a criação), com estes itens:

1. **Conta Google dedicada ao projeto (recomendado):** criar um e-mail só para a Rede Atípica RJ, ex.: `redeatipicarj@gmail.com` (se ainda não existir). Não usar a conta pessoal para ser o dono do projeto — se um dia outra pessoa ajudar, não se mistura com e-mail pessoal. É essa conta que será dona do projeto Firebase.
2. **Nome do projeto no Firebase:** `rede-atipica-rj` (igual ao slug atual).
3. **Região do Firestore:** `us-east1` (Carolina do Sul, EUA) ou `southamerica-east1` (São Paulo). Recomendação: **`southamerica-east1` (São Paulo)** se disponível para Firestore no Spark — menor latência para famílias no RJ. Atenção: **a região do banco não pode ser mudada depois**; decidir antes de criar o primeiro documento. Se São Paulo não estiver disponível no Spark, usar `us-east1`.
4. **Domínio — decidir agora ou depois (não trava o lançamento):**
   - **Opção R$ 0 para lançar:** usar o endereço gratuito do Firebase, algo como `rede-atipica-rj.web.app` (o sufixo exato é definido na criação). Lança hoje, sem custo.
   - **Opção recomendada quando divulgar para valer:** registrar `redeatipicarj.com.br` no Registro.br — **R$ 40,00 por 1 ano** (tabela em vigor desde 2017, conferida em out–nov/2026; 2 anos R$ 76, 5 anos R$ 184). Precisa de CPF ou CNPJ regular no Brasil, em nome do Rafael (não registrar no CPF de outra pessoa). Pagamento por Pix, cartão Visa/Mastercard ou boleto, direto no Registro.br. Verificar antes se `redeatipicarj.com.br` está livre; se não estiver, alternativas: `redeatipicarj.org.br`, `redeatipica-rj.com.br`.
   - O domínio é o **único custo obrigatório** para ter endereço próprio — e é opcional no início.
5. **Aprovar as regras de conteúdo (ver §6):** novas indicações e avaliações entram como `pendente` e só aparecem após aprovação do Rafael; não publicar nome, foto, idade, escola ou diagnóstico de criança; avaliação é sobre o lugar/serviço, não sobre a criança.
6. **Aprovar o texto de privacidade/aviso na página:** "As avaliações são da comunidade e não substituem orientação médica, jurídica ou escolar. Verifique sempre as informações de contato e funcionamento diretamente com o lugar."
7. **Decidir quem modera:** no início, só o Rafael (pelo console do Firebase). Depois, pode-se criar uma tela de moderação simples dentro da própria plataforma.

---

## 4. Passo a passo de execução (para quem for implementar)

### Fase 0 — Contas (Rafael, ~30 min)
1. Criar (ou confirmar) o e-mail do projeto: `redeatipicarj@gmail.com`.
2. Em https://console.firebase.google.com, com essa conta, criar o projeto `rede-atipica-rj` (sem Google Analytics na versão 1, para simplificar — pode ligar depois).
3. Ativar **Firestore Database** (modo produção, não modo de teste) na região decidida no item 3 acima. Criar o banco vazio.
4. Ativar **Firebase Hosting**.
5. (Opcional, depois) Registrar o domínio no Registro.br e apontar o DNS para o Firebase Hosting, seguindo o assistente de domínio personalizado do Firebase (ele dá os registros DNS exatos).

### Fase 1 — Banco de dados (estrutura sugerida)

Coleções do Firestore (nomes em inglês, como já é no artefato atual, para a migração ser direta):

**`listings` (lugares do guia)** — um documento por lugar; `id` numérico atual vira campo, o documento usa ID próprio do Firestore ou o mesmo `id` como string:
```json
{
  "id": 1,
  "name": "Luna ABA Rio de Janeiro",
  "category": "clinicas",           // clinicas | escolas | terapeutas | medicacao | lazer | direitos | servicos
  "specialties": ["aba", "fonoaudiologia", "terapia_ocupacional", "psicopedagogia"],
  "description": "...",
  "address": "...", "neighborhood": "...", "city": "Rio de Janeiro",
  "phone": "...", "whatsapp": "...", "website": "...",
  "sourceUrl": "...", "source": "google_seed",
  "googlePlaceId": "",              // vazio hoje para todos — preencher só com ID verificado, nunca inventar
  "googleMapsUrl": "https://www.google.com/maps/search/?api=1&query=...",
  "featured": false,
  "status": "approved",             // approved | pending | rejected
  "avgRating": null,                // média das avaliações da plataforma (não do Google)
  "reviewCount": 0,
  "createdAt": "2026-12-08T17:10:22.118Z",
  "updatedAt": "..."
}
```
Especialidades (valores já usados): `psicologia`, `fonoaudiologia`, `neuropediatria`, `psicopedagogia`, `nutricao`, `psicomotricidade`, `terapia_ocupacional`, `aba`, `pediatria`, `otorrino`, `dentista`, `oftalmologia`.

**`reviews` (avaliações das famílias)** — um documento por avaliação; **nunca copiar texto de avaliação do Google** (só a plataforma conta para a nota):
```json
{
  "id": "...",
  "listingId": 1,
  "rating": 5,                      // 1 a 5, obrigatório
  "comment": "...",                 // opcional, máx. 500 caracteres
  "authorName": "...",              // primeiro nome ou apelido, opcional — nunca nome completo de criança
  "status": "approved",             // approved | pending | rejected — novas entram como "pending"
  "createdAt": "..."
}
```
A média (`avgRating`) e a contagem (`reviewCount`) do lugar são recalculadas quando uma avaliação é aprovada (na versão 1, pode ser recálculo na leitura ou por uma rotina simples; sem Cloud Functions, fazer o recálculo no próprio envio aprovado ou numa tela de moderação).

**`professional_leads` (interesse de profissionais — aba "Para profissionais")**
```json
{
  "id": "...",
  "name": "...", "businessName": "...", "category": "...",
  "phone": "...", "email": "...", "message": "...",
  "status": "new",                  // new | contacted | converted
  "createdAt": "..."
}
```
Nunca exibir `professional_leads` publicamente — é só para o Rafael entrar em contato.

**Conteúdo fixo (não é banco):** os 6 tópicos de "Passo a passo sobre direitos" (Vale Social RJ, BPC/LOAS, Mediador Escolar & PEI, Isenção de IPVA/IPI/ICMS, Terapias Ilimitadas pelo Plano de Saúde, CIPTEA RJ & Cordão de Girassol) continuam como conteúdo fixo da página, com base legal, passo a passo, documentos e link oficial — não precisam de coleção no banco na versão 1.

**Regras de segurança do Firestore (resumo — implementar antes de publicar):**
- Leitura pública só de `listings` com `status == "approved"` e de `reviews` com `status == "approved"`.
- Escrita pública só para criar `reviews` e `listings` novos, sempre com `status == "pending"`, com validação: `rating` entre 1 e 5, `comment` até 500 caracteres, sem campo de upload.
- Ninguém pode editar ou apagar pela página pública; só o Rafael, pelo console do Firebase (ou por uma tela de admin com login, depois).
- `professional_leads`: só criar; nunca ler pela página pública.

### Fase 2 — Migração dos 22 lugares (dados reais, verificados em 2026-12-08)

Migrar **exatamente** os 22 lugares retornados por `listlistings` no artefato atual (total 22, totalReviews 0). Não inventar lugar, nota ou avaliação. Todos têm `reviewCount: 0`, `avgRating: null` e `googlePlaceId: ""` — migrar assim mesmo, com esses campos vazios/nulos, e preencher `googlePlaceId` só depois, com ID verificado um por um.

| # | Nome | Categoria | Bairro | Especialidades |
|---|---|---|---|---|
| 1 | Luna ABA Rio de Janeiro | clinicas | Rio de Janeiro | aba, fonoaudiologia, terapia_ocupacional, psicopedagogia |
| 2 | Clínica de Terapias Integradas Copacabana | clinicas | Copacabana | neuropediatria, psicologia, terapia_ocupacional, fonoaudiologia, psicopedagogia, psicomotricidade, aba |
| 3 | Jano Saúde | clinicas | Rio de Janeiro | aba, terapia_ocupacional, fonoaudiologia |
| 4 | Espaço CEL | terapeutas | Icaraí (Niterói) | aba, fonoaudiologia, terapia_ocupacional, psicopedagogia |
| 5 | EM México | escolas | Botafogo | — |
| 6 | Mayara Carias — Advocacia Previdenciária | direitos | Rio de Janeiro | — |
| 7 | Macedo Nascimento Advocacia — BPC/LOAS | direitos | Jacarepaguá | — |
| 8 | Sessão Azul | lazer | Rio de Janeiro | — |
| 9 | AquaRio — Sessão Azul | lazer | Gamboa | — |
| 10 | BioParque do Rio — Sessão Azul | lazer | São Cristóvão | — |
| 11 | Kinoplex Madureira — Kinoplex Azul | lazer | Madureira | — |
| 12 | Clínica Médica NeuroCare — Neuropediatria | clinicas | Campo Grande | neuropediatria |
| 13 | Dra. Cintia Lago — Pediatria e TEA | terapeutas | Barra da Tijuca | pediatria |
| 14 | Clínica OTOCARE — Otorrinolaringologia | clinicas | Vila Isabel | otorrino |
| 15 | Clínica OdontoLua — Odontopediatria e Ortodontia | clinicas | Botafogo | dentista |
| 16 | Kids360 — Oftalmopediatria e Estrabismo | clinicas | Tijuca | oftalmologia |
| 17 | Joyce Garrido — Nutrição e Seletividade Alimentar | terapeutas | Del Castilho | nutricao |
| 18 | Farmácia Popular do Brasil — medicamentos gratuitos | medicacao | Rio de Janeiro | — |
| 19 | Equoterapia do Regimento de Polícia Montada (PMERJ) | servicos | Rio de Janeiro | — |
| 20 | Colégio de Aplicação do INES | escolas | Laranjeiras | — |
| 21 | MAST — Lugar de Autista é no MAST | lazer | São Cristóvão | — |
| 22 | Escritório Adrielly Moura — Direito dos Autistas | direitos | Del Castilho | — |

Detalhes completos de cada lugar (endereço, telefone, WhatsApp, site, fonte, link do Google Maps) estão no retorno de `listlistings` do artefato `rede-atipica-rj` — usar esse retorno como fonte da migração, campo a campo, e conferir nome/endereço/telefone um por um antes de publicar. Os 6 tópicos de direitos e os 12 chips de especialidade são conteúdo/filtro da página, não lugares.

**Checklist de migração:** ☐ exportar os 22 do artefato · ☐ importar no Firestore com `status: "approved"` · ☐ conferir contagem (22) e que nenhum tem avaliação · ☐ testar busca por "OTOCARE", filtro Otorrino → 1 resultado, filtro Fonoaudiologia → 4 lugares · ☐ testar avaliação (cria como pendente, não aparece até aprovar) · ☐ testar Indicar (cria como pendente).

### Fase 3 — Publicação e Linktree
1. Publicar a página no Firebase Hosting (`firebase deploy`).
2. Testar no celular: abrir o link, buscar, filtrar por especialidade, avaliar (pendente), indicar (pendente), abrir "Passo a passo sobre direitos".
3. Só então trocar o link no Linktree: em https://linktr.ee/redeatipicarj, substituir o botão do Guia antigo (`.run.app`) pelo novo link público (o `.web.app` gratuito, ou o `redeatipicarj.com.br` se o domínio já estiver pronto). Manter o botão do Instagram.
4. Na bio do Instagram (@redeatipicarj), o link continua sendo o Linktree — não muda nada na bio.
5. Post de lançamento: avisar que o guia novo está no ar e pedir as primeiras avaliações de lugares que as famílias já usam (sem inventar avaliação).

### Fase 4 — Depois do lançamento (rotina)
- **Moderação:** revisar `pending` no console do Firebase (ideal: 1x por dia no início). Aprovar só o que é lugar real, com informação verificável; rejeitar propaganda disfarçada, dado de criança, ofensa ou contato falso.
- **Monitoramento de cota:** olhar 1x por semana o uso do Firestore/Hosting no console. Se as leituras chegarem perto de 50.000/dia com frequência, é sinal de crescimento — e hora de planejar o Blaze com alerta de orçamento (não é urgência no início).
- **Backup:** exportar o Firestore 1x por mês (o console permite exportar; guardar o arquivo fora do Firebase).

---

## 5. Riscos e custos futuros

| Risco / gatilho | O que acontece | Como evitar / o que fazer |
|---|---|---|
| Pico de visitas (post viral) estoura 50.000 leituras/dia ou 360 MB/dia | Site/leituras param até o dia seguinte; **sem cobrança** no Spark | Não é tragédia no Spark — é só indisponibilidade temporária. Mitigar com página leve e cache. Se virar rotina, migrar para Blaze com alerta |
| Migração para o Blaze um dia | Blaze não tem teto de gastos nativo; sem alerta, um pico pode gerar cobrança | Só migrar com alerta de orçamento ativado (ex.: avisar aos US$ 5 e US$ 10) e, se possível, rotina de desligamento por orçamento |
| Supabase/Vercel/Render parecem "mais fáceis" | Pausa por inatividade, proibição comercial, banco expirando em 30 dias (ver §2) | Não trocar sem reavaliar esta tabela |
| Google muda o free tier | Google pode mudar limites com 30 dias de aviso (é o que a própria página do free tier diz) | Revisar os limites 1x por ano; os dados são exportáveis (Firestore é portável) |
| Domínio expira | O `.com.br` congela e depois fica livre para outra pessoa registrar | Registro.br avisa 30 dias antes por e-mail; renovar em dia; considerar pagar 2–5 anos de uma vez (R$ 76 / R$ 184) |
| Custo quando crescer | Blaze: Firestore ~US$ 0,03/100.000 leituras e US$ 0,09/100.000 escritas acima do free; Hosting ~US$ 0,15/GB acima do free (reconfirmar) | O crescimento que gera custo é o mesmo que gera receita de divulgação de profissionais — o custo só deve subir depois da receita |

**Resumo de custos:** lançamento R$ 0 (Firebase Spark + endereço `.web.app`). Único custo opcional: domínio `.com.br` R$ 40/ano. Nenhum outro custo mensal no início.

---

## 6. Checklist de LGPD e moderação básica

- [ ] **Não coletar dado sensível de criança:** o formulário de avaliação/indicação não pede nome completo, idade, foto, escola, diagnóstico ou laudo de criança. Avaliação é sobre o lugar/serviço.
- [ ] **Nome do autor opcional:** só primeiro nome ou apelido; nunca obrigar e-mail ou telefone para avaliar.
- [ ] **Aviso na página:** texto de privacidade + "as avaliações são da comunidade e não substituem orientação médica, jurídica ou escolar".
- [ ] **Moderação antes de publicar:** tudo que família envia entra como `pending`; nada aparece sem aprovação do Rafael.
- [ ] **Direito de remoção:** se um lugar ou uma família pedir remoção de uma avaliação/indicação, remover (marcar `rejected`) e responder.
- [ ] **Dados de profissionais:** `professional_leads` nunca é exibido publicamente; usar só para contato comercial do Rafael.
- [ ] **Não copiar avaliações do Google:** nota e ranking contam só avaliações feitas na plataforma; o link "ver avaliações no Google" aponta para o Google, sem copiar o texto.
- [ ] **Contato do responsável na página:** e-mail do projeto visível (ex.: `redeatipicarj@gmail.com`) para pedidos de correção/remoção.
- [ ] **Links oficiais nos direitos:** cada tópico de "Passo a passo sobre direitos" mantém base legal, passo a passo, documentos e link oficial — e o aviso de que é conteúdo informativo, não consultoria jurídica.

---

## 7. Decisões que o Rafael precisa tomar para executar

1. **Conta Google do projeto:** criar/usar `redeatipicarj@gmail.com`? (recomendado: sim, dedicada)
2. **Domínio agora ou depois?** Lançar no endereço gratuito `.web.app` (R$ 0) e registrar o `.com.br` (R$ 40/ano) depois — ou registrar o domínio já antes do lançamento?
3. **Região do Firestore:** São Paulo (`southamerica-east1`) se disponível, senão `us-east1`? (não muda depois)
4. **Moderação:** aprovar que tudo enviado por família entra como pendente e só aparece após aprovação dele?
5. **Autorização para executar:** confirmar que pode ser criada a conta Firebase do projeto e publicada a versão pública com os 22 lugares migrados, e que o link do Guia no Linktree será trocado pelo novo link.

---

## Fontes (limites consultados em dez/2026 — reconfirmar no dia da execução)

- Google Cloud Free Tier / Always Free (Cloud Run: 2M requisições/mês, 180.000 vCPU-s, 360.000 GiB-s; Firestore: 1 GiB, 50.000 leituras/dia, 20.000 escritas/dia): https://fastero.com/blog/google-cloud-free-tier ; https://exodus.elim.io/blog/google-cloud-free-tier-for-a-small-app ; https://www.epifive.com/blog/google-cloud-free-tier-300-credit-always-free-products
- Firebase Spark vs Blaze (Spark sem cartão e sem cobrança; Firestore 50.000 leituras/dia; Hosting 10 GB / 360 MB por dia; Cloud Functions e Cloud Storage exigindo Blaze desde 03/02/2026): https://dev.to/androve2k/spark-vs-blaze-the-firebase-pricing-guide-i-wish-id-read-sooner-onb ; https://deploymanage.com/firebase-pricing ; https://devshot.co/blog/firebase-pricing
- Supabase Free (500 MB, 50.000 MAU, pausa após 1 semana sem atividade) e Vercel Hobby (uso não comercial apenas; Pro US$ 20/mês): https://www.techplained.com/best-free-hosting ; https://stacksfree.com/blog/free-fullstack-nextjs-vercel-supabase-clerk-2026/
- Render Free (serviço dorme após 15 min, ~1 min para acordar; Postgres gratuito expira em 30 dias; 750 horas/mês): https://render.com/articles/platforms-with-a-real-free-tier-for-developers-in-2026 ; https://expresstech.io/render-pricing/
- Netlify Free (300 créditos/mês; pausa ao acabar) e Cloudflare Pages (requisições estáticas ilimitadas, 500 builds/mês): https://www.stork.ai/blog/how-to-host-a-website-for-free-2026 ; https://dev.to/zawarkhan/netlify-vs-vercel-vs-cloudflare-pages-vs-github-pages-free-plans-compared-2026-15el
- Domínio .com.br R$ 40/ano no Registro.br: https://www.task.com.br/blog/quanto-custa-registrar-dominio-com-br ; https://liberados.com.br/en/where-to-register-a-com-br-domain/
- Dados da plataforma: `listlistings` do artefato `rede-atipica-rj` em 2026-12-08 (22 lugares, 0 avaliações, `googlePlaceId` vazio em todos).
