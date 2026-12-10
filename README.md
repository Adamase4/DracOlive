# El Tresor del Drac — Portal de Tresoreria

Aplicació web (React 19 + TypeScript estricte + Vite + Tailwind CSS v4 + Firebase) per a la gestió econòmica integral d'una colla de foc: llibre de moviments, actes i pressupostos, arqueig i tancament de barres, control de retorns i factures pendents, justificants digitals, importació/exportació Excel/CSV/JSON i generació d'actes imprimibles en PDF.

## Requisits i instal·lació

```bash
npm install
```

Copia `.env.example` a `.env.local` i introdueix les claus del teu projecte Firebase:

```bash
cp .env.example .env.local
```

Variables disponibles:

- `VITE_FIREBASE_API_KEY`
- `VITE_FIREBASE_AUTH_DOMAIN`
- `VITE_FIREBASE_PROJECT_ID`
- `VITE_FIREBASE_STORAGE_BUCKET`
- `VITE_FIREBASE_MESSAGING_SENDER_ID`
- `VITE_FIREBASE_APP_ID`
- `VITE_APP_ID` (per defecte `el-tresor-del-drac-v1`)

## Scripts disponibles

| Ordre | Descripció |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desenvolupament Vite |
| `npm run typecheck` | Executa `tsc -b --noEmit` en mode estricte |
| `npm run lint` | Executa `oxlint` amb `.oxlintrc.json` |
| `npm test` | Executa la suite de tests unitaris amb Vitest |
| `npm run build` | Verifica tipus i genera el bundle de producció a `dist/` |
| `npm run preview` | Previsualitza el build de producció |

## Estructura del projecte

```text
src/
├── components/
│   ├── layout/      # Header, FloatingSidebar (tàctil + teclat), MobileBottomNav
│   ├── modals/      # Modals accessibles (KPI, Detall, Spotlight, Barra, Formularis...)
│   ├── ui/          # Modal base, ConfirmDialog, DracEmblem, MiniSparkline SVG
│   └── views/       # Portada, Control (lazy + Recharts), Moviments, Actes, Pendents, Informes
├── constants/       # Categories, plantilles ràpides i dades oficials inicials
├── hooks/           # useToast, useMediaQuery
├── services/        # firebase.ts (Firestore + Storage amb fallback)
├── types/           # Tipus TypeScript estrictes
└── utils/           # Càlculs comptables, parsers CSV/XLSX segurs, validació, formatters i tests
```

## Seguretat i desplegament de regles Firebase

El repositori inclou regles preparades per desplegar a Firebase:

- [`firestore.rules`](./firestore.rules): validació d'esquema per a moviments i actes, denegació per defecte i plantilla comentada `isTreasurer()` per restringir l'escriptura únicament als comptes autenticats de la Junta.
- [`storage.rules`](./storage.rules): permet pujar justificants d'imatge (< 2 MB) a Firebase Storage en lloc d'incrustar Base64 pesat dins Firestore.

```bash
firebase deploy --only firestore:rules,storage
```
