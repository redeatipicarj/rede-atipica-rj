# ✅ SINCRONIZADO EM 2026-12-08 — as abas Medicação e Doações já estão no pacote
(antes do deploy). Ver o relatório no final deste arquivo.

# SINCRONIZAR ANTES DO DEPLOY — Abas Medicação e Doações faltam neste pacote

**Detectado em 2026-12-08 (pesquisa, antes de qualquer deploy):** este pacote Firebase
foi construído em 2026-12-08 às ~18h38 com 4 abas. Depois disso, Rafael pediu e aprovou
as abas **Medicação** e **Doações** na plataforma (artefato), criadas em 2026-12-08 às
~20h30, e pediu para tirar o alerta de doação de medicamentos da aba Doações (feito às
~20h41). **Este pacote não foi atualizado desde então — se o `firebase deploy` for
feito como está, o site público nasce sem as duas abas novas.**

## O que prova a divergência (verificado em 2026-12-08)

- Artefato (plataforma): `~/workspace/ts-spaces/rede-atipica-rj/client/src/App.tsx`
  - Abas: `type TabId = "guia" | "medicacao" | "doacoes" | "orientacoes" | "indicar" | "profissionais"`
    (linhas ~2020–2025) e renderização `{tab === "medicacao" && <MedicationView />}` /
    `{tab === "doacoes" && <DonationsView />}` (linhas ~2447–2449).
  - `MedicationView` (~linha 1440): busca, aviso "Isto não é orientação médica", painel
    "Observou uma reação? Anote assim" (4 passos), lista de relatos aprovados e formulário
    de relato. Campos do relato: lugar (placeName), bairro, cidade, gratuito ou preço
    pago (priceText), experiência no lugar, para que o medicamento é, experiência de uso
    e efeitos observados, reação observada, como foi conduzido com médico/farmacêutico,
    nome do autor. Sem campo de dose. Tudo entra como pendente e só aparece após curadoria.
  - `DonationsView` (~linha 1834): busca, filtros por tipo (oferta/busca) e por categoria
    de item (brinquedos, roupas, livros, materiais sensoriais, equipamentos), lista de
    anúncios aprovados com botão "Falar no WhatsApp" e formulário. Campos do anúncio:
    tipo, categoria, título, descrição, estado do item, bairro, cidade, nome de contato,
    WhatsApp. Sem categoria de medicamento. Tudo gratuito e com curadoria.
  - O alerta amarelo "Medicamentos não são doados aqui" foi REMOVIDO da aba Doações
    a pedido de Rafael em 2026-12-08 — não recriar esse painel na sincronização.
- Este pacote: `public/index.html` tem só 4 botões de aba (guia/direitos/indicar/
  profissionais, linhas ~19–23); `firestore.rules` só tem as coleções `listings`,
  `reviews` e `professional_leads` — não há coleção para relatos de medicação nem
  para doações; `README-DEPLOY.md` §1 descreve "as 4 abas".
- Nada foi publicado ainda: o site `rede-atipica-rj.web.app` continua sem deploy, o
  Firestore continua vazio e o Linktree continua apontando para a plataforma antiga.
  O deploy/seed continua pausado até a internet do computador de Rafael voltar —
  ele avisará quando voltar.

## O que precisa ser sincronizado antes do deploy (ordem sugerida)

1. **`public/index.html`**: acrescentar os botões "Medicação" e "Doações" na navegação
   de abas, na mesma ordem da plataforma (Guia | Medicação | Doações | Passo a passo
   sobre direitos | Indicar | Para profissionais).
2. **`public/app.js`**: portar as duas telas a partir de `App.tsx` (MedicationView e
   DonationsView), com busca, filtros de doações, avisos de "não é orientação médica"
   e de curadoria, e os dois formulários — mantendo as regras: sem dose, sem
   "remédio + dose + idade da criança", sem doação de medicamento entre famílias,
   sem inventar relatos (as duas abas nascem vazias: 0 relatos e 0 doações).
3. **`firestore.rules`**: criar as regras das duas coleções novas (sugestão: seguir o
   padrão de `reviews` — leitura pública só de `status == "approved"`, criação pública
   só com `status == "pending"`, sem update/delete público). Confirmar os nomes exatos
   das coleções com a implementação do artefato antes de escrever as regras.
4. **`README-DEPLOY.md`**: atualizar §1 (de "4 abas" para 6 abas), §5 (testes das
   duas abas novas: enviar relato e anúncio, conferir que entram como `pending` e
   não aparecem no guia) e §9 (limites: as duas abas nascem vazias).
5. **Testar localmente** (`python3 -m http.server` em `public/`) antes do deploy:
   as 6 abas abrem, os formulários mostram o aviso de curadoria e os envios em modo
   demonstração ficam só no navegador.

## Decisão que fica com Rafael

- **Opção A (recomendada):** sincronizar as duas abas antes do primeiro deploy —
  o site já nasce completo, como ele aprovou hoje, e não há site no ar para quebrar.
- **Opção B:** deployar agora com 4 abas e acrescentar Medicação/Doações numa v1.1 —
  mais rápido, mas o lançamento sai sem dois recursos que ele pediu hoje e o Linktree
  vai divulgar um guia incompleto.
- Em qualquer opção, **não** recriar o alerta de doação de medicamentos na aba
  Doações e **não** inventar relatos ou doações para encher as abas.

## Relatório da sincronização (feita em 2026-12-08, antes do deploy)

- `public/index.html`: botões "Medicação" e "Doações" na navegação, ordem Guia |
  Medicação | Doações | Passo a passo sobre direitos | Indicar | Para profissionais;
  seções novas com aviso "Isto não é orientação médica", painel "Observou uma
  reação? Anote assim", busca, lista vazia honesta e os dois formulários.
- `public/app.js`: telas portadas (busca, filtros de doações, formulários, envio
  como `pending` com aviso de curadoria; modo demonstração guarda só no navegador).
- `firestore.rules`: coleções `medication_reports` e `donations` no padrão de
  `reviews` (leitura só de `approved`, criação só como `pending`, sem update/delete).
- `README-DEPLOY.md`: §1 (6 abas), §2 (checklist local das duas abas), §5
  (testes no ar + moderação das duas coleções), §6 (resumo das regras) e §9
  (as duas abas nascem vazias: 0 relatos, 0 anúncios).
- Testes locais: `node --check` OK; HTTP 200 em index.html, app.js, styles.css,
  config.js e data/listings.json; 6 abas e os 2 formulários presentes no HTML
  servido; todos os 14 IDs usados pelo JS existem; nenhum campo de dose, nenhuma
  categoria de medicamento em Doações e nenhum painel "Medicamentos não são
  doados aqui" no pacote.
- Pendente para o deploy (Rafael, no computador): gerar a chave de serviço,
  rodar o seed dos 22 lugares, `firebase deploy`, testar
  https://rede-atipica-rj.web.app e só então trocar o botão do Guia no Linktree.
  Nada foi publicado nesta sincronização.
