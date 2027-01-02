# Mashintoch Admin

The internal console for Chatterly and PerceptOS, at `admin.mashintoch.com`. It holds no data and no
secrets: everything comes from the admin API in `mashintoch-server` (`src/admin`), which checks the
person's role on every request.

Setup, deploying, DNS, Cloudflare Access, granting admin and the API are in
`mashintoch-server/docs/ADMIN.md`.

## Run it

```sh
npm install
# .env.local: the names are in .env.example
npm run dev        # http://localhost:3002
npm run typecheck && npm run lint && npm run build
```

Run the API against an in-memory database for local work (`scripts/dev-memory.ts` in the server), not
the real one.

## Layout

- `app/login`, `app/invite`, `app/(portal)/*`: the screens, one folder each.
- `components/shell.tsx`: navigation, and sending people without an admin session to sign in.
- `components/ui.tsx`, `components/menu.tsx`, `app/console.css`: PerceptOS's console design. Keep them in step with it.
- `components/action.tsx`: confirms an action and asks why. `components/reauth.tsx`: asks for the password or Google when the
  API wants it, then the same call goes again.
- `components/charts.tsx`: the columns and lines on Users and Metrics. `lib/csv.ts`: the CSV downloads.
- `components/command.tsx`: search (Ctrl or Cmd+K). `components/mail-html.tsx`: an email's HTML, in a sandbox.
- `components/error-boundary.tsx`: one failing tab says so and the rest of the page keeps working.
- `lib/role.ts`: hides what a role can't do. The API decides.
- `lib/api.ts`: every call to the API. `lib/types.ts`: what it answers.
- `next.config.mjs`: the content security policy, noindex and no-framing headers.

Opening a user or a message is written to the audit log, so those pages load once and don't refetch in
the background.
