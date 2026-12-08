# Mail and receipt server

The React contact page saves a draft in the current tab. On the receipt page, **Send brief to studio** submits the reviewed details to Express. MongoDB records the brief and both outgoing mail jobs in one write. The studio gets the full brief with the contact’s reply address. The customer gets the reference, service summary and studio reply address.

## Run locally

Use Node.js 20.19.5 or newer with MongoDB Server's `mongod` on PATH. In PowerShell at the project root, run the following on first setup.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
npm run build
npm run db:syrena
```

Keep that terminal open and run `npm start` in a second terminal. Open [the contact page](http://127.0.0.1:4000/contact). For frontend development, run `npm run dev` in a third terminal. Vite proxies `/api` to port 4000.

The Syrena MongoDB process listens on `127.0.0.1:27018` and stores data in `.syrena-studio/mongodb-27018` under your user profile. Create a separate Compass connection named **Syrena Studio** using `mongodb://127.0.0.1:27018/syrena`, then open **syrena → receipts**. This instance starts empty on first use. Any receipts submitted to the older instance stay there unless you transfer them. Stop the API and then the dedicated database with Ctrl+C in their respective terminals.

## Enable email

Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM`, and `STUDIO_EMAIL` in the server’s environment or private `.env` file. Use a sender authorized by your mail provider. Restart the server after changing configuration. With SMTP unset the server accepts briefs and keeps mail pending across restarts. Port 465 uses implicit TLS. Other remote ports require STARTTLS. A loopback SMTP catcher can accept plain SMTP for development.

The worker retries each recipient independently with increasing delays, up to eight attempts. Accepted requests can be retried with the same submission key. A crash between SMTP acceptance and recording success can cause a repeat email. Each retry uses the same Message-ID for that recipient.

## Back up and recover

While the server runs it checks hourly for a backup and writes one on startup if needed. It creates a compressed receipt archive when the last archive is at least 24 hours old. Completed archives older than 14 days are removed after a successful backup. Each archive contains receipt details and delivery states read during the export.

The default directory for new archives is `.receipt-backups/syrena-27018` in the repository root. Earlier archives remain in `.receipt-backups`. For recovery after losing the server disk, set `BACKUP_DIR` to a separate private, encrypted backup volume or network mount dedicated to this database. Archives contain contact details. Restrict access to the service and recovery operators.

```powershell
npm run receipts -- backup
npm run receipts -- status
```

To recover, restore a trusted archive into a new database. The restore command validates the archive in a staging collection and refuses to overwrite an existing receipts collection.

```powershell
$env:MONGODB_DB = 'syrena_recovery'
npm run receipts -- restore 'D:\backups\your-archive.ndjson.gz'
npm run receipts -- status
```

Previously sent jobs stay sent. Pending jobs from an archive are held for review because delivery may have completed after the backup. Check the mail provider’s records, then requeue individual held or failed jobs using the key and recipient shown by `status`.

```powershell
npm run receipts -- retry <receipt-key> customer
```

Use `studio` for the studio recipient. To switch over, stop the original server and start the application with `MONGODB_DB` set to the recovered database and its own backup directory. Remove the shell override with `Remove-Item Env:MONGODB_DB` when finished.

## Host and verify

Run `npm start` under a process supervisor with a persistent MongoDB deployment. Put the service behind HTTPS. By default Express binds to loopback. Set `HOST` for the deployment network and configure `TRUSTED_PROXY_IPS` with the addresses of your actual reverse proxies for per-client rate limiting. Use `GET /api/health` to check API and database availability. Monitor the mail queue with the status command and monitor the age of the last archive on the backup volume.

`npm run test:receipts` exercises the HTTP API, duplicate requests, mail retries and backup recovery against MongoDB with locally captured email. It creates and removes uniquely named test databases on loopback MongoDB or the host selected by `TEST_MONGODB_URI`.
