# Midsommar på Rostorp – anmälan

En sida där gästerna anmäler sig till midsommarfirandet, väljer vad de vill vara med på och får en bekräftelse på e-post med vad de ska betala via Swish.

- **Sidan** ligger på GitHub Pages: <https://filipjoha46-ui.github.io/Midsommar/>
- **Arrangörsvyn**: <https://filipjoha46-ui.github.io/Midsommar/admin.html>
- **Anmälningarna** sparas i ett Google Kalkylark som du äger, via ett litet Google Apps Script som också kontrollerar koden och skickar bekräftelsemejlen från ditt Gmail-konto.

## Så fungerar det

**Gästerna**
1. Skriver in koden (firandet är privat). Knappen uppe till höger byter mellan svenska och engelska.
2. Har två flikar: **Anmälan** och **Info** (beskrivning, datum, plats med kartlänk, sista anmälningsdag och bilder från tidigare år). På Anmälan väljer hur många de anmäler och skriver ett namn per person.
3. Väljer vem de är kopplade till. Det styr resten:
   - **Elias, Filip, Gustav, Emma, Viktor:** bara midsommarpaketet, 350 kr per person (midsommarlunch, grillkväll, logdans, frukost).
   - **Alla andra:** svarar ja/nej på logdans (130 kr) och grillkväll (50 kr).
4. Skriver e-post (obligatoriskt), telefon och allergier (valfritt).
5. Ser vad de ska betala och en Swish-knapp. Programmet för just deras grupp kommer i bekräftelsemejlet, på det språk de valt.
6. Längst ner finns bilder från tidigare år och kontaktadressen filip.joha46@gmail.com.

**Arrangörerna** (arrangörskoden, sidan `admin.html`)
- Antal personer, paket, pengar totalt/betalt/obetalt
- Antal per aktivitet och per koppling
- Lista med sök och filter, klicka "Ej betalt" för att markera betalning, ✕ för att ta bort
- Export till Excel, och allt finns dessutom direkt i kalkylarket

## Installation (en gång, ca 5 minuter)

1. **Skapa kalkylarket.** Gå till <https://sheets.new> och döp arket till t.ex. "Midsommar anmälningar".
2. **Öppna skriptet.** I kalkylarket: *Tillägg → Apps Script*.
3. **Klistra in koden.** Ta bort allt som står i `Code.gs` och klistra in innehållet från [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
4. **Välj koder.** Byt `BYT-MIG` och `BYT-MIG-ADMIN` högst upp mot gästkoden och arrangörskoden. Skriv dem bara där, i Google – inte här på GitHub, eftersom repot är offentligt. Spara (diskett-ikonen).
5. **Godkänn.** Välj funktionen `setup` i listan överst och klicka *Kör*. Google frågar om behörighet: välj ditt konto → *Avancerat* → *Gå till … (osäkert)* → *Tillåt*. (Varningen kommer för att skriptet är ditt eget och inte granskat av Google.) Fliken "Anmälningar" skapas.
6. **Driftsätt.** *Driftsätt → Ny driftsättning* → kugghjulet → *Webbapp*.
   - Kör som: **Jag**
   - Vem har åtkomst: **Alla**
   - Klicka *Driftsätt* och kopiera **webbappens URL** (slutar på `/exec`).
7. **Koppla ihop.** Klistra in URL:en som `apiUrl` i [`config.json`](config.json) (eller skicka den till Claude). När ändringen ligger på GitHub är anmälan öppen.

**Ändrar du något i `Code.gs` senare** (t.ex. koderna): spara, och gör sedan *Driftsätt → Hantera driftsättningar → penna → Version: Ny version → Driftsätt*. URL:en är densamma.

## Ändra innehåll

Allt som visas – program per grupp, beskrivning, datum och plats (`details`), kontaktadress, priser, personer, Swish-nummer – står i [`config.json`](config.json). Text som finns på två språk skrivs som `{ "sv": "...", "en": "..." }`. Google-skriptet läser samma fil, så priserna stämmer alltid överens. Ändringar syns inom 5 minuter.

## Bra att veta

- Mejlen skickas från Google-kontot som driftsatte skriptet. Ett vanligt Gmail-konto kan skicka cirka 100 mejl per dag.
- Svarar en gäst på bekräftelsemejlet hamnar svaret hos `contactEmail` i config.json.
- Galleriets bilder och bildtexter ligger i `index.html` (bilderna i `images/`, texterna i `i18n.js`).
- Har du redan klistrat in skriptet i Google: klistra in nya `Code.gs` igen (behåll dina koder) och välj **Driftsätt → Hantera driftsättningar → redigera → Ny version**, så får mejlen engelska och de nya uppgifterna.
- Repot är offentligt: program, priser och listan med namn går att läsa på GitHub. Koderna och anmälningarna ligger bara hos Google.
- Swish-knappen öppnar Swish-appen med nummer, belopp och meddelande ifyllt (fungerar på mobilen). Numret visas också så att man kan swisha manuellt.

## Testa lokalt

Kräver Node.js 18 eller senare, inga paket behövs:

```bash
npm run dev
```

Öppna <http://localhost:3000> (gästkod `sommar`, arrangörskod `admin`). Testservern kör det riktiga `Code.gs` med ett låtsaskalkylark i minnet, och mejlen sparas som filer i `tools/outbox/`.
