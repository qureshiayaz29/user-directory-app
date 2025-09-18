This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Deploy on Fly.io (Production)

This project is prepared for Fly.io deployment using a Docker image and a persistent volume for SQLite.

### Prerequisites
- Install Fly CLI: https://fly.io/docs/hands-on/install-flyctl/
- Login: `fly auth login`

### 1. Pick / set app name
Edit `fly.toml` and set a unique value for `app` (e.g. `your-unique-users-app`). Or:
```
fly apps create your-unique-users-app
```
Update `fly.toml` `app = "your-unique-users-app"`.

### 2. Create persistent volume (stores SQLite DB)
Choose a region (check `fly platform regions`), example `ams`:
```
fly volumes create data_volume --size 1 --region ams
```
Size (in GB) can be increased later. Volume mounts at `/app/data` (see `fly.toml`).

### 3. Deploy
```
fly deploy
```
This builds the Docker image (using the provided `Dockerfile`) and starts the machine.

### 4. Health check
After deploy:
```
fly status
curl https://<app-name>.fly.dev/api/health
```
You should receive JSON: `{ "ok": true, ... }`.

### 5. Scaling (optional)
Set a small shared VM and memory:
```
fly scale vm shared-cpu-1x --memory 512
fly scale count 1
```
(Automatic start/stop is enabled in `fly.toml`).

### 6. Logs & troubleshooting
```
fly logs
fly machines list
fly ssh console   # (for interactive shell)
```

### 7. SQLite backups (manual)
```
fly ssh console -C "sqlite3 /app/data/app.db '.backup /app/data/backup_$(date +%F).db'"
fly ssh console -C "ls -l /app/data"
```
Download with `fly ssh sftp get /app/data/backup_YYYY-MM-DD.db` if needed.

### 8. Environment variables
`DATA_DIR` is set in `fly.toml` to `/app/data`. Override (if needed):
```
fly secrets set DATA_DIR=/app/data
```
(Not required unless you change the path.)

### 9. Local production test
```
npm run build
npm run start:prod
# http://localhost:3000
```
Or Docker:
```
docker build -t users-app .
docker run -p 3000:3000 -v $(pwd)/data:/app/data users-app
```

### 10. Rolling updates
Re-deploy on changes:
```
fly deploy
```
Rollback (choose image):
```
fly releases list
fly deploy --image <IMAGE_REF>
```

### 11. Security headers
Configured in `next.config.ts`. For stronger CSP later, add a `Content-Security-Policy` header after auditing inline scripts.

### 12. Rate limiting / extras (optional)
For public exposure, consider adding a tiny middleware limiting POSTs to `/api/favorites`.

### Summary
- Persistent favorites stored in mounted volume.
- Health endpoint: `/api/health`.
- Background stale refresh (15 min TTL) stays active.
- Minimal operational footprint suitable for a low-cost Fly.io app.
