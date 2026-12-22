# Setting up Klaritee Writing Engine

The Writing Engine needs no configuration. `npm install` then `npm run dev` gives you the complete
engine at [http://localhost:3003](http://localhost:3003): the workspace and the
`POST /api/write-analyze` API. This page covers the one optional setting and hosted operation.

## Local mode (the default)

With no settings, the engine runs on your computer with no account, no key, no database, and no
outside network call. Analysis happens inside the server process. Nothing you paste is stored.

The development and production servers listen on every network interface. If other people on your
network can reach your computer, they can send drafts to it too. Set an access key before you expose
it beyond your own computer.

## Access key for hosted use

Settings go in a file named `.env.local` in this folder. Start from the template:

```bash
cp .env.example .env.local
```

| Variable | Default when not set | Set it to |
| --- | --- | --- |
| `WRITE_ENGINE_KEY` | No key. Every request is accepted | Require `Authorization: Bearer <WRITE_ENGINE_KEY>` on `POST /api/write-analyze` |

With a key set, a request without the matching header returns `401` with
`{ "success": false, "error": "Unauthorized" }`. The key is read when each request arrives, so a
restart picks up a change and no rebuild is needed.

```bash
curl -X POST http://localhost:3003/api/write-analyze \
  -H "Authorization: Bearer $WRITE_ENGINE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"text": "Following up on your deployment blocker. This fix resolves the staging failures. Reply approve before Friday."}'
```

The workspace page sends no key. With a key set, the page shows `Unauthorized` for every run, and
the API serves callers that hold the key.

## Deploying

The Writing Engine is a standard Next.js application. To deploy it on its own, set the project root
to `apps/write`, the build command to `npm run build`, and the start command to `npm start`. Use
Node.js 24 or newer. Set `WRITE_ENGINE_KEY` in the host's environment settings rather than in a
committed file.

## Node.js version

The release is built and tested on Node.js 24. The engine itself uses only the standard `crypto`
module, and the determinism check gives the same hashes on Node.js 22 and 24.
