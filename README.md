# DocuFlow — atelier de code (séance 3)

Tout le monde repart de **ce même point de départ** : la partie A (MVC → hexagonal) est faite.
Les règles métier sont dans `src/domain/`, les cas d'usage dans `src/application/`, les ports dans `src/ports/`, les adaptateurs dans `src/adapters/`.

Aujourd'hui, deux évolutions :

- **Partie B — Les événements** (≈ 80 min) : ne plus faire attendre le logiciel de paie, et prévenir les salariés.
- **Partie C — L'intégration continue** (≈ 50 min) : GitHub vérifie tout seul, à chaque push, que rien n'est cassé.

> Binôme : une personne au clavier, l'autre lit les consignes et relit. On échange à chaque étape.
>
> Convention : le code est en anglais. Les commentaires, messages et noms de tests restent en français.
>
> Chaque étape a **son test**. Lancez-le avant de commencer (il est rouge), puis après (il doit être vert).
> Bloqué plus de 5 minutes ? Ouvrez les indices 💡 dans l'ordre, puis appelez le formateur.

---

## Démarrer (5 min)

```bash
npm install
npm run test:non-regression   # 12 tests verts : votre filet de sécurité
npm start                     # http://localhost:3000/?user=sarah  (Ctrl+C pour arrêter)
```

Les fichiers marqués **FOURNI** sont à lire, pas à écrire. Les endroits à compléter sont marqués `TODO B2`, `TODO B3`…

---

## Partie B — Les événements

**Le besoin** : en fin de mois, le logiciel de paie dépose 450 fiches de paie d'un coup.
Chaque dépôt attend la fin de l'indexation (extraction du texte, comme un OCR) avant de répondre.

**L'idée** : `UploadDocument` ne fait plus l'indexation lui-même. Il **annonce un fait** (« un document a été déposé »),
et ceux que ça intéresse réagissent **juste après**.

> Comme le livreur qui dépose le colis et vous envoie un SMS : il ne reste pas sur le palier à attendre que vous l'ouvriez.

```
AVANT  : dépôt ──► règles ──► stockage ──► audit ──► indexation (25 ms) ──► réponse 201
APRÈS  : dépôt ──► règles ──► stockage ──► audit ──► publier DocumentUploaded ──► réponse 201
                                                          │
                                                          ├──► abonné 1 : indexer       (juste après)
                                                          └──► abonné 2 : prévenir      (juste après)
```

### Étape B1 — Mesurer avant de changer (5 min)

```bash
npm run bench
```

Notez le **temps de réponse moyen** et le nombre de fiches **trouvables à la fin des dépôts**. Vous comparerez à l'étape B5.

### Étape B2 — Publier l'événement (10 min)

Lisez d'abord les deux fichiers **fournis** :

| Fichier                                   | Ce qu'il contient                                                                         |
| ----------------------------------------- | ----------------------------------------------------------------------------------------- |
| `src/ports/EventBus.ts`                   | le **port** : l'événement `DocumentUploaded` et les deux méthodes `publish` / `subscribe` |
| `src/adapters/events/InMemoryEventBus.ts` | l'**adaptateur** : une file d'attente en mémoire. `publish()` rend la main tout de suite  |

Puis complétez les 3 `TODO B2` de `src/application/UploadDocument.ts`.

✅ `npm run test:b2`

<details>
<summary>💡 Indice 1 — la dépendance</summary>

Elle se déclare comme `searchIndex`, avec un `?` pour la rendre facultative :

```ts
import type { EventBus } from "../ports/EventBus";
// …
eventBus?: EventBus;
```

</details>

<details>
<summary>💡 Indice 2 — publier ou indexer</summary>

```ts
if (this.deps.eventBus) {
  this.deps.eventBus.publish({
    type: "DocumentUploaded",
    document: doc,
    content: request.content,
  });
} else if (this.deps.searchIndex) {
  // … l'indexation actuelle, inchangée
}
```

Remarquez qu'on n'écrit **pas** `await` devant `publish` : on n'attend pas les abonnés.

</details>

**Question à se poser** : pourquoi l'audit, lui, reste-t-il **avant** la réponse ? (Relisez la demande du client sur l'audit.)

### Étape B3 — Brancher le bus (10 min)

Rien n'est encore abonné : si vous lancez l'application, plus rien n'est indexé !
Complétez le `TODO B3` de `src/app.ts`, le **point de composition** (le seul fichier qui branche les adaptateurs aux ports).

✅ `npm run test:b3` puis `npm run test:non-regression` (toujours 12 verts ?)

Le test B3 rend l'indexation volontairement lente (300 ms) et vérifie que le dépôt répond quand même en moins de 150 ms.

<details>
<summary>💡 Indice 1 — créer et abonner</summary>

```ts
import { InMemoryEventBus } from "./adapters/events/InMemoryEventBus";
// …
const eventBus = new InMemoryEventBus();
eventBus.subscribe("DocumentUploaded", (event) =>
  searchIndex.index(
    event.document.id,
    event.document.title + " " + event.content,
  ),
);
```

</details>

<details>
<summary>💡 Indice 2 — le test dit encore « plus de 150 ms »</summary>

Avez-vous bien passé le bus à `UploadDocument` ? Remplacez `searchIndex` par `eventBus` dans ses dépendances :

```ts
uploadDocument: new UploadDocument({ repository, storage, auditLog, eventBus }),
```

</details>

### Étape B4 — Un deuxième abonné : prévenir le salarié (15 min)

**Nouvelle demande du client** : « Quand une fiche de paie ou un contrat me concerne, je veux être prévenu. »

Avec les événements, on ajoute ce comportement **sans modifier `UploadDocument`**.

Fichiers **fournis** : le port `src/ports/Notifier.ts` et l'adaptateur `src/adapters/notifications/ConsoleNotifier.ts` (il affiche le message dans le terminal, à la place d'un vrai e-mail).

1. Complétez `handle()` dans `src/application/NotifyConcernedEmployee.ts` (`TODO B4`). ✅ `npm run test:b4`
2. Abonnez-le dans `src/app.ts` (`TODO B4`).
3. Vérifiez à la main : `npm start`, puis déposez le contrat de Hugo avec `requests.http` (ou la commande ci-dessous). Le message 📧 apparaît dans le terminal du serveur.

```bash
curl -X POST localhost:3000/documents -H 'content-type: application/json' -H 'x-user-id: sarah' \
  -d '{"title":"Hugo employment contract","department":"hr","confidential":true,"concernedEmployee":"hugo","mimeType":"application/pdf","content":"Permanent contract"}'
```

<details>
<summary>💡 Indice 1 — handle()</summary>

```ts
const employee = event.document.concernedEmployee;
if (!employee) return;
await this.deps.notifier.notify(
  employee,
  `Un nouveau document vous concerne : ${event.document.title}`,
);
```

</details>

<details>
<summary>💡 Indice 2 — l'abonnement dans app.ts</summary>

```ts
import { NotifyConcernedEmployee } from "./application/NotifyConcernedEmployee";
import { ConsoleNotifier } from "./adapters/notifications/ConsoleNotifier";
// …
const notifyConcernedEmployee = new NotifyConcernedEmployee({
  notifier: new ConsoleNotifier(),
});
eventBus.subscribe("DocumentUploaded", (event) =>
  notifyConcernedEmployee.handle(event),
);
```

</details>

### Étape B5 — Mesurer à nouveau (5 min)

```bash
npm run bench
```

Comparez avec B1, puis répondez en binôme (on en parle tous ensemble ensuite) :

1. Le temps de réponse a-t-il changé ? Pourquoi ?
2. Combien de fiches sont trouvables **juste après** le dernier dépôt ? Est-ce gênant pour le client ?
3. Pour ajouter la notification, quels fichiers avez-vous modifiés ? Lequel n'avez-vous **pas** touché ?
4. A-t-on créé des microservices ?

---

## Partie C — L'intégration continue avec GitHub Actions

**Le besoin** : vous êtes plusieurs à modifier DocuFlow. Qui vérifie, à chaque modification, que les tests passent, que l'architecture est respectée et que l'application démarre ?
Réponse : **un robot**. À chaque push, GitHub lance ces vérifications sur une machine à lui et affiche ✅ ou ❌.

> **Pas besoin de Docker sur votre poste.** L'image Docker est construite par GitHub, sur ses serveurs.

```
git push ──► GitHub Actions
              ├── job « test »   : install → typecheck → architecture → tests
              └── job « docker » : build de l'image → démarrage → appel de /health
                   (seulement si « test » est vert)
```

### Étape C1 — Mettre le projet sur GitHub (10 min)

1. Sur <https://github.com/new>, créez un dépôt **vide** nommé `docuflow` (public, sans README).
2. Dans le dossier du projet :

```bash
git init
git add .
git commit -m "DocuFlow session 3"
git branch -M main
git remote add origin https://github.com/<votre-login>/docuflow.git
git push -u origin main
```

3. Ouvrez l'onglet **Actions** du dépôt : un premier pipeline tourne déjà (il ne fait presque rien pour l'instant).

<details>
<summary>💡 Git demande un mot de passe, ou refuse le push</summary>

- Le plus simple : dans VS Code, panneau **Source Control** › _Publish to GitHub_ (il gère la connexion).
- Ou bien, avec le terminal : `gh auth login` (GitHub CLI), puis relancez `git push`.
- Message `refusing to allow … without workflow scope` : votre jeton n'a pas le droit de modifier les pipelines. Reconnectez-vous avec `gh auth login`, qui demande ce droit.
</details>

### Étape C2 — Le premier vrai pipeline (20 min)

Ouvrez `.github/workflows/ci.yml` et complétez le `TODO C2` : installer Node, installer les dépendances, vérifier les types, lancer les tests.

```bash
git add . && git commit -m "CI: typecheck and tests" && git push
```

✅ Dans l'onglet **Actions**, le job `test` est vert. Cliquez dessus : chaque étape affiche ce qu'elle a fait.

<details>
<summary>💡 Indice 1 — la structure d'une étape</summary>

Une étape, c'est soit une **action** toute faite (`uses:`), soit une **commande** (`run:`) :

```yaml
- name: Install Node 22
  uses: actions/setup-node@v4
  with:
    node-version: 22
    cache: npm

- name: Install dependencies
  run: npm ci
```

`npm ci` installe exactement les versions de `package-lock.json` : la machine de GitHub a les mêmes que vous.

</details>

<details>
<summary>💡 Indice 2 — le YAML est refusé</summary>

En YAML, **l'indentation compte** (des espaces, jamais de tabulations). Chaque `- name:` d'une étape est aligné avec le `- name: Get the code` déjà présent.

</details>

<details>
<summary>💡 Indice 3 — la partie B n'est pas finie et les tests sont rouges</summary>

Remplacez temporairement `npm test` par `npm run test:non-regression`.

</details>

### Étape C3 — Faire respecter l'hexagone (15 min)

Le schéma de l'hexagone dit : « les dépendances pointent vers le centre ». Rien n'empêche pourtant quelqu'un d'importer Express dans le domaine.
Le script **fourni** `scripts/check-architecture.ts` transforme ce schéma en **règle vérifiée**.

1. Lancez `npm run lint:architecture` : une seule règle est vérifiée (celle de `src/domain`).
2. Complétez le `TODO C3` du script : la règle de `src/application`.
3. Ajoutez l'étape `Architecture rules` dans `ci.yml` (`TODO C3`), puis poussez.

✅ `npm run lint:architecture` affiche « 2 règle(s) vérifiée(s) », et l'étape est verte sur GitHub.

<details>
<summary>💡 Indice — la règle de l'application</summary>

Inspirez-vous de celle du domaine :

```ts
{
  folder: "src/application",
  forbidden: [/^express$/, /^(node:)?fs$/, /\/adapters\//],
  why: "un cas d'usage parle aux ports, jamais directement aux adaptateurs ni à Express",
},
```

</details>

### Étape C4 — Fabriquer et tester l'image Docker (15 min)

Lisez le `Dockerfile` **fourni** (5 instructions commentées). Puis ajoutez dans `ci.yml` un 2e job `docker` (`TODO C4`) :

1. ne démarre que si `test` est vert : `needs: test` ;
2. récupère le code ;
3. construit l'image : `docker build -t docuflow .` ;
4. lance un conteneur : `docker run -d --name docuflow -p 3000:3000 docuflow` ;
5. vérifie qu'il répond (le « smoke test ») : `curl --fail --retry 10 --retry-delay 2 --retry-all-errors http://localhost:3000/health`.

✅ Deux jobs verts, reliés par une flèche, dans l'onglet **Actions**.

<details>
<summary>💡 Indice — le début du job</summary>

Le job `docker` se place au même niveau que `test` (même indentation) :

```yaml
docker:
  runs-on: ubuntu-latest
  needs: test
  steps:
    - name: Get the code
      uses: actions/checkout@v4

    - name: Build the image
      run: docker build -t docuflow .
```

Ajoutez ensuite les étapes 4 et 5 sur le même modèle.

</details>

<details>
<summary>💡 Bonus — voir pourquoi le conteneur ne démarre pas</summary>

```yaml
- name: Show container logs if something failed
  if: failure()
  run: docker logs docuflow
```

</details>

### Étape C5 — Casser exprès (20 min)

Un pipeline qui est toujours vert ne prouve rien. On va vérifier qu'il **attrape** les erreurs.
Pour chaque scénario : créez une branche, faites la modification, poussez, ouvrez une **pull request** et lisez le ❌.

```bash
git checkout -b bug-1
# … la modification …
git commit -am "Bug 1" && git push -u origin bug-1
# sur GitHub : « Compare & pull request », puis regardez les vérifications
git checkout main
```

| #   | Le bug                       | La modification                                                                     | Quelle étape doit devenir rouge ? |
| --- | ---------------------------- | ----------------------------------------------------------------------------------- | --------------------------------- |
| 1   | **Fuite de données**         | dans `src/domain/rules.ts`, faites que `canRead` renvoie toujours `true`            | à vous de prévoir                 |
| 2   | **Raccourci d'architecture** | en haut de `src/domain/rules.ts`, ajoutez `import type { Request } from "express";` | à vous de prévoir                 |
| 3   | **Image cassée**             | dans le `Dockerfile`, remplacez `src/server.ts` par `src/main.ts`                   | à vous de prévoir                 |

Pour chacun, **avant** de pousser, notez quelle étape va échouer. Après, comparez.

Questions :

1. Pour le bug 3, pourquoi le `docker build` est-il vert alors que l'image ne marche pas ?
2. Le bug 2 compile et tous les tests passent. Que se passerait-il sans l'étape « Architecture rules » ?
3. Bonus : dans _Settings › Branches_, ajoutez une règle sur `main` qui **exige** que la CI soit verte avant de fusionner. Essayez de fusionner la PR du bug 1.

---

## Toutes les commandes

| Commande                          | Rôle                                                   |
| --------------------------------- | ------------------------------------------------------ |
| `npm start`                       | lance DocuFlow sur le port 3000                        |
| `npm run test:non-regression`     | le filet de sécurité de l'API (vert du début à la fin) |
| `npm run test:b2` / `:b3` / `:b4` | les tests de la partie B                               |
| `npm test`                        | tous les tests                                         |
| `npm run lint:architecture`       | vérifie le sens des dépendances de l'hexagone          |
| `npm run typecheck`               | vérification TypeScript                                |
| `npm run bench`                   | la fin de mois : 450 fiches de paie                    |
