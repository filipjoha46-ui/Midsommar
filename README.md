# Midsummer sign-up

A small Swedish-language website where guests sign up for our private midsummer event, choose what they want to attend, and see what they owe (to pay later). Organisers get an overview page with headcounts, who is going to what, and who has paid.

## How it works

**Guests** (`/`): the page shows the Rostorp logo. After the code they see a description of the event, and once they choose who they are connected to, the program for that group (set in `config.js` under `programs`).
1. Enter the event code (the event is private).
2. Enter their name and choose **who they are connected to**.
3. The next questions depend on that choice:
   - **Connected to Elias, Filip, Gustav, Emma or Viktor:** offered the **Midsummer package, 350 kr** (midsummer lunch, BBQ, log dance and breakfast). If they say no, they get the single-activity questions below.
   - **Everyone else:** *Log dance 130 kr* (yes/no) and *BBQ 50 kr* (yes/no).
4. Optional phone/e-mail and allergies/comments.
5. They see the total and a payment reference (e.g. `M1004`). Payment is done later.

**Organisers** (`/admin`, log in with the admin code)
- Number of people, packages, money to collect / paid / unpaid
- Headcount per activity (package guests count for lunch, BBQ, log dance and breakfast)
- Headcount per connection
- List of everyone with search and filters; click **Unpaid/Paid** to mark payment; ✕ to delete
- Export to CSV (opens in Excel)

## Run it

Requires Node.js 18 or newer. No dependencies to install.

```bash
EVENT_CODE=your-guest-code ADMIN_CODE=your-admin-code npm start
```

Then open http://localhost:3000.

### Settings (environment variables)

| Variable | What it is |
|---|---|
| `EVENT_CODE` | Code guests need to sign up (not case-sensitive) |
| `ADMIN_CODE` | Code for the overview page. Keep it different from `EVENT_CODE` |
| `PAYMENT_INFO` | Optional extra payment note shown under the Swish box |
| `SESSION_SECRET` | Any long random string; keeps people logged in across restarts |
| `DATA_DIR` | Folder where registrations are saved (default `./data`) |
| `PORT` | Port to listen on (default 3000) |

People, program, activities, prices and the Swish number are in `config.js`.

Guests choose how many people they register (1–15) and enter one name each; the answers apply to the whole group. After sending, a **Swish button** opens the Swish app with number, amount and message (the reference) filled in, with the number shown for manual payment as a fallback.

## Putting it online

Registrations are saved to `DATA_DIR/registrations.json`, so the host needs **persistent storage**:

- **Railway / Fly.io / Render (paid tier):** deploy this repository (a `Dockerfile` is included), attach a volume mounted at `/data`, and set the variables above.
- **Any small VPS:** `npm start` behind a reverse proxy with HTTPS.

Back up by downloading the CSV from the overview page.
