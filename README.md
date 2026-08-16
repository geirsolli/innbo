# Innbo-katalogen (Cloudflare-versjon)

Dette er en frittstående, enkel versjon av inventar-appen for Cloudflare Pages.
Data lagres kun lokalt i nettleseren din (IndexedDB) — ingen innlogging, ingen
deling mellom personer eller enheter. Hver enhet/nettleser får sin egen liste.

## Hva du trenger

1. En gratis konto på [cloudflare.com](https://dash.cloudflare.com/sign-up)
2. En Anthropic API-nøkkel fra [console.anthropic.com](https://console.anthropic.com) (for bildeanalysen)
3. En GitHub-konto (enkleste måte å koble prosjektet til Cloudflare Pages)
4. Node.js installert lokalt hvis du vil teste før du publiserer (valgfritt)

## Steg 1: Last opp koden til GitHub

Last opp denne mappen til en ny GitHub-repo, f.eks. via [github.com/new](https://github.com/new)
(dra-og-slipp-opplasting i nettleseren fungerer fint hvis du ikke bruker `git` fra terminalen).

## Steg 2: Koble til Cloudflare Pages

1. Gå til [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**
2. Velg repoet du lastet opp
3. Under **Build settings**:
   - Framework preset: **Vite**
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Under **Environment variables**, legg til:
   - `ANTHROPIC_API_KEY` → din hemmelige API-nøkkel (denne blir ALDRI sendt til nettleseren —
     kun brukt av server-funksjonen i `functions/api/analyze-photo.js`)
5. Trykk **Save and Deploy**

Etter et par minutter får du en adresse som `https://innbo-katalogen.pages.dev`.

## Steg 3 (valgfritt): Test lokalt før du publiserer

```bash
npm install
npm run build
npx wrangler pages dev ./dist
```

Dette kjører appen med Cloudflare sin lokale simulator, inkludert server-funksjonen for
bildeanalyse. Husk å sette `ANTHROPIC_API_KEY` som miljøvariabel lokalt også:

```bash
npx wrangler pages dev ./dist --binding ANTHROPIC_API_KEY=din-nøkkel-her
```

`npm run dev` (vanlig Vite) fungerer for alt UNNTATT bildeanalysen, siden den krever
Cloudflares funksjonsmiljø.

---

## Viktig å vite om denne "enkle" versjonen

- **Data lever kun i denne nettleseren, på denne enheten.** Bytter du nettleser, enhet, eller
  sletter nettleserdata, er inventarlisten borte. Ta jevnlige sikkerhetskopier med
  "CSV + bilder"-knappen i appen.
- **Ingen deling.** Skal flere personer se/redigere samme liste, trenger du versjonen med
  ekte database (den Supabase-baserte varianten jeg laget tidligere) i stedet.
- **Bilder lagres som base64 i IndexedDB**, som tåler mye mer enn localStorage — vanligvis
  ingen praktisk grense for en privatbolig, men veldig mange bilder (100+) kan gjøre appen
  tregere over tid.

## Hvordan API-nøkkelen holdes trygg

Bildeanalysen går via `functions/api/analyze-photo.js`, en Cloudflare Pages Function som
kjører på serveren. Nettleseren din sender kun bildet dit — den ser aldri selve
API-nøkkelen din, som kun finnes som miljøvariabel i Cloudflare.

## Filstruktur

```
innbo-cloudflare/
├── functions/api/analyze-photo.js   Server-funksjon (Cloudflare Pages Function)
├── src/
│   ├── App.jsx                       Hovedappen
│   ├── components/
│   │   ├── RoomCard.jsx               Rom med bilder og gjenstandsliste
│   │   ├── ItemRow.jsx                Gjenstand-rad m/ merke, modell, kvittering osv.
│   │   ├── PhotoTile.jsx              Bilde-miniatyr
│   │   └── PrintReport.jsx            PDF-utskriftsvisning
│   └── lib/
│       ├── db.js                      IndexedDB-lagring (via idb-keyval)
│       └── helpers.js                 Delte hjelpefunksjoner + AI-kall
├── wrangler.toml                     Cloudflare-konfigurasjon
└── package.json
```

## Kostnad

Cloudflare Pages er gratis for dette bruksområdet. Anthropic API-kall koster noen få
øre per bilde-analyse.
