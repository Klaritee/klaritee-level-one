# Setting up Klaritee Focus

Focus needs no configuration. `npm install` then `npm run dev` gives you the complete product at
[http://localhost:3002](http://localhost:3002): the workspace, every report, the extensions and the
API. This page covers the optional pieces.

Settings go in a file named `.env.local` in this folder. Start from the template:

```bash
cp .env.example .env.local
```

| Variable | Default when not set | Set it to |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | No sign-in. One local user | Turn on sign-in with Clerk |
| `DATABASE_URL` | Built-in database in `.focus-data/` | Store API keys in a Neon database |
| `FOCUS_DATA_DIR` | `.focus-data` in this folder | Keep the built-in database somewhere else |

## Local mode (the default)

With no Clerk keys, Focus has no sign-in page. Everyone who can open the address is the same single
user, named `local`, and owns the same API keys. This suits one person on their own computer.

The server listens on every network interface. If other people on your network can reach your
computer, they can use Focus and manage its API keys too. Turn on sign-in before you expose it beyond
your own computer.

## Sign-in with Clerk

1. Create an application at [clerk.com](https://clerk.com).
2. Copy its publishable key and secret key into `.env.local`:

   ```bash
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_...
   CLERK_SECRET_KEY=sk_...
   ```

3. Rebuild and restart. The publishable key is built into the browser code, so a change needs a new
   build:

   ```bash
   npm run build
   ```

   ```bash
   npm start
   ```

   With `npm run dev`, restart the development server instead.

Sign-in turns on only when both keys are set. The workspace, Settings, Extensions, Guide, FAQ and
Founding Firm pages then ask the visitor to sign in, each user has their own API keys, and Settings
shows the Clerk account with Manage account and Sign out. Analysis requests need a signed-in session
or an API key.

API keys created in local mode belong to the user `local`. After you turn on sign-in, no Clerk user
is `local`, so those keys still authenticate API calls but no one can see or revoke them from
Settings. Revoke them before you switch, or start with an empty database.

## Your own database

API keys live in the built-in database unless `DATABASE_URL` is set. The built-in database is
[PGlite](https://pglite.dev), PostgreSQL compiled to WebAssembly, running inside the Focus server and
storing its files in `.focus-data/`. It needs no installation and keeps its data between restarts.

Only one server process can use a `.focus-data/` folder at a time. To run more than one process, or
to deploy Focus, use Neon:

1. Create a database at [neon.tech](https://neon.tech).
2. Apply the schema:

   ```bash
   psql "<your Neon connection string>" -v ON_ERROR_STOP=1 -f migrations/008_focus_api_keys.sql
   ```

3. Put the connection string in `.env.local`:

   ```bash
   DATABASE_URL=postgresql://...
   ```

Focus talks to Neon through Neon's serverless driver, which sends each statement over HTTPS;
`DATABASE_URL` requires a Neon connection string rather than a standard TCP PostgreSQL endpoint.

Only API keys are stored. Contracts and analysis results are never stored: they exist only in the
request that produced them.

To start the built-in database over, stop the server and delete the `.focus-data` folder.

## Chrome extension

Open **Extensions** in the app and download the Chrome extension. The download is built for the
address you downloaded it from, so the extension sends contracts to that server. Then:

1. Unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, and choose **Load unpacked**.
3. Select the unzipped folder, the one that contains `manifest.json`.

The extension reads the page you are on and sends its text to your Focus server. With sign-in on,
sign in to Focus in the same Chrome profile first.

To build the extension for another server without opening the app:

```bash
npm run package:extension -- --origin https://contracts.example.com
```

The file is written to `dist/klaritee-extension.zip`.

## Word add-in

Word loads add-ins only from HTTPS addresses with a certificate it trusts. Over plain `http://`,
the add-in manifest downloads but Word will not load the task pane.

On your own computer, the Next.js development server can serve HTTPS with a locally generated
certificate:

```bash
npm run dev -- --experimental-https
```

Then open [https://localhost:3002/downloads](https://localhost:3002/downloads), download the Word
add-in manifest from there, and in Word choose **Insert → Add-ins → Upload My Add-in** and select the
file. The manifest is built for the address you downloaded it from, and each address gets its own
add-in ID.

On a server, put Focus behind HTTPS and download the manifest from its HTTPS address.

## Deploying

Focus is a standard Next.js application.

- Use Node.js 24 or newer.
- Set `DATABASE_URL` to a Neon database. The built-in database writes to local disk, which
  ephemeral serverless platforms discard between invocations.
- Set the Clerk keys before the build if you want sign-in.
- The extension download and the Word manifest use the address in each request. Behind a proxy,
  make sure the original host reaches the app.

## References

- [focus.klaritee.com/replicate#assessment](https://focus.klaritee.com/replicate#assessment)
- [focus.klaritee.com/specification](https://focus.klaritee.com/specification)
