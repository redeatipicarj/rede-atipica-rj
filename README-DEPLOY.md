# README-DEPLOY — Publicar a Rede Atípica RJ no Firebase (plano Spark, R$ 0)

**Data:** 8 de dezembro de 2026
**Decisões já aprovadas pelo Rafael:**
- Conta Google do projeto: **familiaatipicarj@gmail.com** (dona do projeto — nunca envie a senha a ninguém)
- Sem domínio `.com.br` por enquanto — lançar no endereço gratuito `.web.app`
- Região do Firestore: **southamerica-east1 (São Paulo)** — a mais próxima do Rio de Janeiro; o Firebase não tem região no Rio. **Não muda depois de criar o banco.**
- Curadoria aprovada: toda avaliação e indicação entra como `pending` e só aparece após aprovação do Rafael. Isso está escrito no site, nos formulários e na mensagem após o envio.

**O que este pacote é:** o site público pronto para publicar, com os 22 lugares reais, as regras de segurança e o script de migração.
**O que este pacote NÃO é:** o site ainda **não está no ar**. Nenhuma conta foi criada, nada foi publicado. Faltam só os passos do Rafael abaixo (criar o projeto + deploy).

---

## 1. O que tem nesta pasta

| Arquivo/pasta | Para que serve |
|---|---|
| `PLANO-HOSPEDAGEM.md` | A pesquisa e a comparação que escolheram o Firebase Spark |
| `public/index.html` | A página: 6 abas — Saúde e Terapias, Medicação, Doações, Passo a passo sobre direitos, Indicar, Para profissionais |
| `public/styles.css` | O visual do site |
| `public/app.js` | A lógica: busca, filtros, 12 chips de especialidade, botão contextual por especialidade, detalhe do lugar, avaliação com estrelas, formulários, abas Medicação (relatos com experiência de uso/reações, sem dose) e Doações (ofertas e buscas, sem medicamentos) |
| `public/config.js` | **Preencher** com a configuração do projeto Firebase (passo 3) |
| `public/data/listings.json` | Cópia dos 22 lugares, usada só no modo demonstração (antes de configurar o Firebase) |
| `data/listings.json` | **Fonte da migração:** os 22 lugares reais, com `reviewCount: 0`, `avgRating: null` e `googlePlaceId: ""` |
| `firebase.json` | Configuração do Hosting (publica a pasta `public/`) |
| `firestore.rules` | Regras de segurança (ver §6) — inclui as coleções `medication_reports` e `donations` |
| `firestore.indexes.json` | Índices das consultas do site |
| `.firebaserc` | Projeto padrão: `rede-atipica-rj` |
| `scripts/seed.mjs` | Migração dos 22 lugares para o Firestore (via Admin SDK) |
| `package.json` | Dependências (`firebase` e `firebase-admin`) |

---

## 2. Testar localmente antes de publicar (opcional, sem conta)

No computador, dentro desta pasta:

```bash
cd rede-atipica-rj-public
python3 -m http.server 8000 --directory public
```

Abra http://localhost:8000 no navegador. Como `public/config.js` ainda está com `apiKey: "PREENCHER"`, o site abre em **modo demonstração**: mostra os 22 lugares de `public/data/listings.json`, e os envios (avaliação/indicação) ficam só no navegador de quem testou — **não vão para nenhum banco**. É só para testar busca, filtros e formulários.

Checklist do teste local:
- [ ] Busca por "OTOCARE" mostra 1 resultado
- [ ] Chip **Otorrino** mostra 1 resultado e o cartão “Conhece um bom otorrino?” com o botão “Indicar Otorrino”
- [ ] Clicar no botão abre a aba Indicar com o selo amarelo “Indicando para: Otorrino” e o chip marcado; “Trocar especialidade” limpa
- [ ] Chip **Fonoaudiologia** mostra 4 lugares
- [ ] Aba “Passo a passo sobre direitos” abre os 6 cartões (Vale Social RJ, BPC/LOAS, Mediador Escolar & PEI, Isenção de IPVA/IPI/ICMS, Terapias Ilimitadas pelo Plano de Saúde, CIPTEA RJ & Cordão de Girassol)
- [ ] Formulários mostram o aviso “Cada avaliação e indicação passa por curadoria antes de ser publicada.” e, após enviar, “Obrigado! Sua avaliação/indicação foi enviada e passará por curadoria antes de aparecer no guia.”
- [ ] Clicar num lugar abre o detalhe, com as 5 estrelas no topo do formulário de avaliação e o texto “Seja a primeira família a avaliar” (todos têm 0 avaliações)
- [ ] Aba “Medicação” abre com o aviso “Isto não é orientação médica”, o painel “Observou uma reação? Anote assim”, o texto “Nenhum relato aprovado ainda” e o formulário completo (lugar, compra/gratuito, preço, experiência no lugar, para que é o medicamento, experiência de uso, reação e condução com médico/farmacêutico) — sem nenhum campo de dose
- [ ] Enviar um relato na aba Medicação: aparece “Obrigado! Seu relato foi enviado e passará por curadoria antes de aparecer na aba Medicação.” e o relato **não** aparece na lista (fica só no navegador, em modo demonstração)
- [ ] Aba “Doações” abre com busca, filtros por tipo (oferta/busca) e por categoria (brinquedos, roupas, livros, materiais sensoriais, equipamentos, outros — nenhuma categoria de medicamento) e o texto “Nenhum anúncio aprovado ainda”; não há nenhum painel sobre medicamentos
- [ ] Enviar um anúncio na aba Doações: aparece “Obrigado! Seu anúncio foi enviado e passará por curadoria antes de aparecer na aba Doações.” e o anúncio **não** aparece na lista

---

## 3. Criar o projeto (Rafael, ~30 min, com a conta familiaatipicarj@gmail.com)

> **Nunca envie a senha dessa conta a ninguém.** Você cria e usa a conta; ninguém precisa da senha.

1. Entre em https://console.firebase.google.com com **familiaatipicarj@gmail.com**.
2. Clique em **Adicionar projeto** (ou Criar projeto). Nome: `rede-atipica-rj`. **Google Analytics já está ativado** — foi decisão do Rafael em 2026-12-08 para coletar dados de visitas como evidência para futuros parceiros (o projeto já foi criado assim; não desligue).
3. Com o projeto criado, vá em **Firestore Database** (menu Construir) → **Criar banco de dados** → modo **Produção** (não "modo de teste") → região **southamerica-east1 (São Paulo)**. Confirme: a região **não pode ser mudada depois**.
4. Vá em **Hosting** (menu Construir) → **Começar** / **Get started** e siga até concluir (é só ativar; o deploy vem no passo 5).
5. **Regras de segurança (importante, antes de publicar):** em Firestore Database → **Regras**, cole o conteúdo de `firestore.rules` desta pasta e clique em **Publicar**. Sem isso, o banco fica aberto ou bloqueado.
6. Pegue a configuração web: **Configurações do projeto** (engrenagem) → **Seus apps** → **Web** (`</>`). Copie o objeto `firebaseConfig` e cole os valores em `public/config.js`, substituindo os `"PREENCHER"` (mantenha `projectId: "rede-atipica-rj"`).

### Instalar as ferramentas (uma vez, no computador)

```bash
npm install -g firebase-tools
firebase login
# Faça login com familiaatipicarj@gmail.com no navegador que abrir
cd rede-atipica-rj-public
npm install
```

---

## 4. Migrar os 22 lugares (antes do primeiro deploy)

Os 22 lugares já verificados entram como `approved`. Só o dono do projeto pode gravá-los assim — por isso o seed usa a chave de serviço:

1. No console do Firebase: **Configurações do projeto → Contas de serviço → Gerar nova chave privada**. Salve o arquivo como `serviceAccount.json` **dentro desta pasta**.
   - ⚠️ **Nunca envie esse arquivo a ninguém e nunca suba para repositório público.** Ele dá acesso total ao banco. O `.gitignore` desta pasta já o ignora.
2. Rode:
   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npm run seed
   ```
   Esperado: `Concluído: 22 lugares migrados. Avaliações: 0`.
3. Confira no console: **Firestore → listings** deve ter 22 documentos (`listing-1` a `listing-22`), todos com `status: "approved"`, `reviewCount: 0`, `avgRating: null` e `googlePlaceId: ""`.
4. Depois do seed, **apague ou guarde `serviceAccount.json` num lugar seguro fora desta pasta** (não deixe no computador compartilhado).

> Se preferir não usar a chave de serviço: dá para importar os 22 lugares pelo console (Firestore → coleção `listings` → adicionar documento um a um, com os campos de `data/listings.json`). É mais lento, mas não precisa da chave.

---

## 5. Publicar e testar no ar

```bash
firebase deploy
```

O Firebase vai mostrar o endereço, algo como:

```
https://rede-atipica-rj.web.app
```

Teste no celular, com esse link:
- [ ] Abre o guia com os 22 lugares
- [ ] Busca "OTOCARE" → 1 resultado; filtro Otorrino → 1; Fonoaudiologia → 4
- [ ] Avaliar um lugar com 5 estrelas: aparece “Obrigado! Sua avaliação foi enviada e passará por curadoria antes de aparecer no guia.” e a avaliação **não** aparece no guia ainda
- [ ] No console (Firestore → `reviews`): a avaliação está lá com `status: "pending"`
- [ ] Indicar um lugar: entra em `listings` com `status: "pending"` e também não aparece no guia
- [ ] Aba “Passo a passo sobre direitos” abre os 6 cartões
- [ ] Aba “Medicação”: o aviso “Isto não é orientação médica” e o painel “Observou uma reação? Anote assim” estão visíveis; enviar um relato mostra a mensagem de curadoria e o relato **não** aparece na lista; no console (Firestore → `medication_reports`): o relato está lá com `status: "pending"` e sem campo de dose
- [ ] Aba “Doações”: filtros por tipo e categoria funcionam; enviar um anúncio mostra a mensagem de curadoria e o anúncio **não** aparece na lista; no console (Firestore → `donations`): o anúncio está lá com `status: "pending"`; nenhum anúncio de medicamento pode ser criado (não há categoria de medicamento)
- [ ] Aba “Para profissionais”: o envio entra em `professional_leads` e **não** aparece publicamente em lugar nenhum

### Como aprovar (moderação — Rafael)

No console do Firebase → Firestore:
- `reviews` com `status: "pending"` → abra o documento e mude para `"approved"` para publicar, ou `"rejected"` para recusar.
- `listings` com `status: "pending"` → confira se é um lugar real e com informações verificáveis antes de mudar para `"approved"`.
- `medication_reports` com `status: "pending"` → confira se o relato não traz dose nem junta nome do remédio + dose + idade da criança, e se não tem orientação médica ("tome isso", "pare aquilo"). Só então mude para `"approved"`.
- `donations` com `status: "pending"` → confira se o item é brinquedo, roupa, livro, material sensorial ou equipamento, em bom estado e gratuito, e recuse qualquer anúncio de medicamento. Só então mude para `"approved"`.
- Quando uma avaliação é aprovada, a média (`avgRating`) e a contagem (`reviewCount`) do lugar **não se atualizam sozinhas** nesta versão 1 (não há Cloud Functions no plano Spark). Atualize no documento do lugar em `listings`: recalcule a média das avaliações aprovadas e a contagem. Na próxima versão, isso pode virar uma tela de moderação dentro do próprio site.
- Rotina sugerida: revisar os pendentes 1x por dia no início; aprovar só lugar real e avaliação sobre o lugar/serviço (sem nome, foto, idade, escola ou diagnóstico de criança; sem propaganda disfarçada ou ofensa).

---

## 6. Regras de segurança (resumo do firestore.rules)

- Leitura pública: só `listings`, `reviews`, `medication_reports` e `donations` com `status == "approved"`.
- Escrita pública: só **criar** `reviews`, `listings`, `medication_reports` e `donations` novos, sempre com `status == "pending"`, nota de 1 a 5, comentário até 500 caracteres, sem upload.
- `medication_reports`: sem campo de dose; relato só com `placeName`, `acquisitionType` (compra/gratuito) e `authorName` obrigatórios.
- `donations`: só `kind` oferta/busca e categorias brinquedos, roupas, livros, materiais sensoriais, equipamentos e outros — nenhuma categoria de medicamento.
- Ninguém edita ou apaga nada pela página pública. Só o dono, pelo console.
- `professional_leads`: só criar; nunca ler pela página pública.
- Sem upload de foto/arquivo (o plano Spark não tem Cloud Storage na v1).

---

## 7. Trocar o link no Linktree

Só depois de testar o link no ar:

1. Abra https://linktr.ee/redeatipicarj (com a conta do projeto).
2. Substitua o botão do Guia antigo (o link `.run.app`) pelo novo link público `https://rede-atipica-rj.web.app` (o endereço exato que o `firebase deploy` mostrou).
3. Mantenha o botão do Instagram.
4. Na bio do Instagram (@redeatipicarj), o link continua sendo o Linktree — não muda nada na bio.
5. Post de lançamento: avise que o guia novo está no ar e peça as primeiras avaliações de lugares que as famílias já usam (sem inventar avaliação).

---

## 8. Depois do lançamento (rotina)

- **Moderação:** revisar `pending` 1x por dia no início (ver §5).
- **Cota:** olhar 1x por semana o uso de Firestore/Hosting no console. Limites do Spark: 50.000 leituras/dia, 20.000 escritas/dia, 360 MB/dia de transferência. Se estourar, o serviço para até o dia seguinte — **não gera cobrança**.
- **Backup:** exportar o Firestore 1x por mês pelo console e guardar o arquivo fora do Firebase.
- **Domínio (futuro, opcional):** quando quiser, registrar `redeatipicarj.com.br` no Registro.br (R$ 40/ano) e apontar no Firebase Hosting → Domínio personalizado. Não é preciso para lançar.

## 9. Limitações conhecidas desta versão

- Sem upload de foto/arquivo (Spark v1).
- Sem Cloud Functions: a média e a contagem de avaliações são atualizadas manualmente na moderação (ver §5).
- `googlePlaceId` está vazio em todos os 22 lugares — preencher só com ID verificado, um por um, nunca inventar. O link do Google Maps usa nome + endereço até lá.
- Avaliações: 0 reais no lançamento. Não foram inventadas nem copiadas do Google.
- Medicação e Doações nascem vazias: 0 relatos e 0 anúncios no lançamento. Não foram inventados. Ambas as abas só mostram o que for aprovado na curadoria.
