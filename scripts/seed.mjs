// Migração dos 22 lugares reais para o Firestore — via Admin SDK (dono do projeto).
// Por que Admin: as regras firestore.rules só permitem criar lugares como
// "pending" pela página pública. Os 22 lugares já verificados entram como
// "approved" — só o dono do projeto pode gravar assim, com a chave de
// serviço. Ninguém mais consegue.
// Uso (ver README-DEPLOY.md §4):
//   npm install
//   Baixe a chave de serviço no console do Firebase (Configurações do projeto
//   > Contas de serviço > Gerar nova chave privada) e salve como
//   serviceAccount.json NESTA PASTA. Nunca envie esse arquivo a ninguém,
//   nunca suba para repositório público.
//   GOOGLE_APPLICATION_CREDENTIALS=./serviceAccount.json npm run seed
// O script lê data/listings.json e grava cada lugar na coleção "listings"
// com o documento id = "listing-<id>" e status "approved".
// É idempotente: rodar de novo não duplica (set com merge no mesmo id).
// NÃO inventa nota, avaliação ou googlePlaceId: todos entram com
// reviewCount 0, avgRating null e googlePlaceId "" — como estavam no artefato.
import { readFileSync } from "node:fs";
import admin from "firebase-admin";

const data = JSON.parse(readFileSync(new URL("../data/listings.json", import.meta.url), "utf8"));
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("ERRO: defina GOOGLE_APPLICATION_CREDENTIALS apontando para serviceAccount.json (ver README-DEPLOY.md §4).");
  process.exit(1);
}
admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: "rede-atipica-rj" });
const db = admin.firestore();
let ok = 0;
for (const l of data.listings) {
  const { firestoreId, ...rest } = l;
  await db.collection("listings").doc(`listing-${l.id}`).set(
    { ...rest, updatedAt: admin.firestore.FieldValue.serverTimestamp() }, { merge: true });
  ok++;
  console.log(`ok listing-${l.id}: ${l.name}`);
}
console.log(`\nConcluído: ${ok} lugares migrados. Esperado: 22. Avaliações: 0 (nenhuma foi criada).`);
console.log("Confira no console: Firestore > listings deve ter 22 documentos, todos com status approved.");
