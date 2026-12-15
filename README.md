<div align="center">
  <img src="public/icon-192.png" alt="ReTrack Logo" width="80" height="80" />
  <h1>ReTrack</h1>
  <p><strong>Self-hosted &amp; local-first return QR code, barcode, and drop-off receipt tracker.</strong></p>
  <p>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2563eb.svg" alt="MIT License" /></a>
    <img src="https://img.shields.io/badge/backend-Node.js%20%2B%20SQLite-10b981.svg" alt="Node.js + SQLite" />
    <img src="https://img.shields.io/badge/clients-PWA%20%2B%20Android%20(Capacitor)-6366f1.svg" alt="PWA + Android" />
    <img src="https://img.shields.io/badge/languages-English%20%7C%20Deutsch-64748b.svg" alt="English and German" />
  </p>
</div>

---

**ReTrack** keeps all your online return labels, QR codes, drop-off receipts, and shipment tracking links in one place (Amazon, DHL, Hermes, DPD, GLS, UPS, Zalando, Otto, eBay, and more) — with zero cloud lock-in.

Run it as a lightweight **self-hosted Docker web app / PWA**, or install the **Android app** (Capacitor) either connected to your server or **100% locally offline on-device** using IndexedDB.

<div align="center">
  <img src="docs/screenshots/dashboard-pending.png" alt="ReTrack Pending Returns Dashboard" width="760" />
  <br />
  <sub><em>Pending returns dashboard: quick screenshot/camera capture, shared and private return cards, isolated QR codes, direct tracking links, and one-tap Parcel Shop Mode.</em></sub>
</div>

---

## Screenshots

<details>
<summary><strong>Show more screenshots</strong> (QR Isolation &amp; OCR, Parcel Shop Mode, Completed Receipts &amp; Settings)</summary>

### Mobile Workflow: Capture, Parcel Shop Mode & Receipts

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="docs/screenshots/capture-ocr.png" alt="Smart QR Isolation and OCR Capture" width="260" /><br />
        <sub><strong>Smart QR Isolation &amp; 1-Click OCR</strong><br />Automatically crops QR codes from screenshots, detects text lines as tappable chips, and fills item &amp; carrier fields.</sub>
      </td>
      <td align="center" width="33%">
        <img src="docs/screenshots/parcel-shop-mode.png" alt="Parcel Shop Mode Lightbox" width="260" /><br />
        <sub><strong>Parcel Shop Mode (Batch Swipe)</strong><br />High-contrast full-screen QR codes with swipe navigation across open packages, original-screenshot toggle, and Screen Wake Lock.</sub>
      </td>
      <td align="center" width="33%">
        <img src="docs/screenshots/completed-receipts.png" alt="Completed Returns and Drop-Off Receipts" width="260" /><br />
        <sub><strong>Receipts &amp; Shipment Tracking</strong><br />Archive drop-off receipts with automatic tracking-number OCR and direct carrier tracking links.</sub>
      </td>
    </tr>
  </table>
</div>

### Automation, Reminders & Backups

<div align="center">
  <img src="docs/screenshots/settings.png" alt="ReTrack Settings: Auto-Cleanup, Webhooks and Backup" width="740" />
  <br />
  <sub><em>Configurable storage hygiene (auto-cleanup), deadline reminder webhooks (ntfy, Gotify, Discord), and 1-click JSON backup &amp; restore.</em></sub>
</div>

</details>

---

## Key Features

### Capture, QR Isolation & Client-Side OCR
- **Smart QR Code Isolation:** Automatically locates QR codes inside uploaded screenshots (`jsQR`), crops them cleanly with a quiet zone, and keeps the full original screenshot as a toggleable fallback.
- **Multiple Input Methods:** Scan QR or 1D barcodes live via camera (`html5-qrcode`), upload screenshots/labels, paste directly from the clipboard (`Ctrl + V` on desktop), or share screenshots straight from shopping apps via the **Android Web-Share-Target** menu.
- **Client-Side Text Recognition:** Runs OCR locally in the browser (`Tesseract.js`) to suggest item names and carriers without sending images to external APIs.
- **1-Click Text Chips:** Displays detected lines from the return label as tappable chips so you rarely need to type manually.

### Parcel Shop Mode & Proof of Return
- **Batch-Swipe Lightbox:** Opens all pending returns in high contrast on a crisp white card so parcel shop clerks can scan codes effortlessly. Swipe left/right across packages, toggle the original screenshot anytime, and keep your display awake automatically via the *Screen Wake Lock API*.
- **Receipt OCR & Direct Tracking:** Photograph or upload your printed drop-off receipt. ReTrack extracts carrier tracking numbers (e.g. `JJD...`, `0034...`, `1Z...`, `H...`), unlocks direct **Track Shipment** links (DHL, Hermes, DPD, GLS, UPS), and moves the return to *Completed*.

### Dual-Mode Architecture & Household Sharing
- **Server or 100% Local Offline Mode:** Connect to your self-hosted Express + SQLite backend, or leave the server URL blank to store all returns and images locally on-device in IndexedDB.
- **Lightweight Device Profiles & Privacy:** Assign a profile name once in *Settings* (sent via `X-Device-User` — no login friction or expiring sessions). Returns can be shared across a household or marked **Private** so they are visible only on your profile.
- **Bilingual Dark UI (EN / DE):** Clean dark-mode interface with instant **English / German** language switching in the top bar.

### Automation, Reminders & Data Portability
- **Deadline Reminders (Webhooks):** Built-in background scheduler sends push notifications via **ntfy**, **Gotify**, or **Discord** when pending returns stay open longer than your configured threshold.
- **Storage Hygiene (Auto-Cleanup):** Automatically remove old image files or entire records for completed returns after 30, 60, 90, 180, or 365 days (with dry-run preview and manual trigger).
- **1-Click Backup & Restore:** Export and restore the entire database—including all QR codes, screenshots, and receipts—as a single portable JSON archive.

---

## Android App

<p>
  <a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://app/%7B%22id%22%3A%22de.grosserlacher.retrack%22%2C%22url%22%3A%22https%3A%2F%2Fgithub.com%2Fgrosserlacher%2Fretrack%22%2C%22author%22%3A%22grosserlacher%22%2C%22name%22%3A%22ReTrack%22%7D">
    <img src="https://raw.githubusercontent.com/ImranR98/Obtainium/main/assets/graphics/badge_obtainium.png" alt="Get it on Obtainium" height="64" />
  </a>
  <!-- Uncomment once published on F-Droid:
  <a href="https://f-droid.org/packages/de.grosserlacher.retrack/">
    <img src="https://f-droid.org/badge/get-it-on.png" alt="Get it on F-Droid" height="64" />
  </a>
  -->
</p>

Don't want to run a server—or want a native wrapper connected to your homelab? ReTrack ships as a standalone Android APK built with **Capacitor**:

- **Application ID:** `de.grosserlacher.retrack`
- **Two Modes:** Works **100% locally offline** out of the box (IndexedDB), or connects to your self-hosted ReTrack server via *Settings → Server URL*.
- **Homelab Friendly:** Trusts user-installed CA certificates (`network_security_config.xml`) for self-signed HTTPS setups and includes camera permission for live barcode scanning.
- **Direct Download:** Grab the latest `ReTrack-Light-Standalone.apk` from [GitHub Releases](https://github.com/grosserlacher/retrack/releases) (automatically built by `.github/workflows/build-apk.yml` on every push and `v*` tag).

---

## Quick Start (Self-Hosted)

### Option 1: Prebuilt Docker Image (Recommended)

Create a `docker-compose.yml` file:

```yaml
services:
  return-tracker:
    image: ghcr.io/grosserlacher/retrack:latest
    container_name: retrack
    ports:
      - "3000:3000"
    volumes:
      - ./data:/app/data
      - ./uploads:/app/uploads
    restart: unless-stopped
```

Start the container:

```bash
docker compose up -d
```

Open `http://<your-server-ip>:3000` in your browser.

To update later:

```bash
docker compose pull && docker compose up -d
```

### Option 2: Build from Source (Live-Mount Development)

```bash
git clone https://github.com/grosserlacher/retrack.git
cd retrack
docker compose up -d --build
```

The included [docker-compose.yml](docker-compose.yml) exposes port **`3456:3000`** and mounts `./public` live into the container so frontend changes in `public/` take effect immediately on browser refresh.

### Option 3: Run Locally with Node.js

Requires **Node.js 20+**:

```bash
npm install
npm start
```

Set the optional `PORT` environment variable (defaults to `3000`).

---

## Usage & Workflow

1. **Initial Setup (Settings Tab):**
   - Enter your name under **Device Profile** (e.g. `Alex`) and click **Save**.
   - If using a self-hosted server from the Android app, enter your server URL (e.g. `https://retrack.example.com`) and click **Connect** — or leave it empty for local offline mode.
2. **Capture a Return:**
   - **Android Share Menu:** Take a screenshot of the return QR code in your shopping app, tap *Share*, and choose **ReTrack**.
   - **Desktop Clipboard:** Take a screenshot containing the QR code and item title, open ReTrack, and press `Ctrl + V` (or select a file).
   - **Live Camera:** Tap **Start Camera Scanner** to scan a physical label or another screen.
3. **Verify & Save:**
   - ReTrack isolates the QR code and extracts the item name, carrier, and tracking code (with clickable OCR text chips). Toggle **Keep return private** if desired and click **Save Return**.
4. **At the Parcel Shop:**
   - Tap **Parcel Shop Mode** (top bar or card header) to cycle through all pending return codes in full-screen high contrast.
5. **Attach Drop-Off Receipt & Track:**
   - Under *Drop-Off Receipt* on the return card, snap a photo of your receipt and tap **Save Receipt (incl. Tracking OCR)**. ReTrack extracts the tracking number, unlocks **Track Shipment**, and moves the entry to *Completed*.

---

## Operations: Backup, HTTPS & PWA Notes

### Persistent Data & Backup
- `data/returns.db` — SQLite database containing all returns and settings
- `uploads/` — Stored QR crops, original screenshots, and drop-off receipts

Use *Settings → Data Backup → Download Backup* for a 1-click JSON archive containing both database records and base64-encoded images (compatible between Server Mode and Android Local Mode).

### HTTPS, Camera & PWA Installation
Modern browsers require **HTTPS** (or `http://localhost`) for:
1. Service Worker registration, PWA installation, and **Web-Share-Target**
2. Camera access (`getUserMedia`)
3. **Screen Wake Lock API** in Parcel Shop Mode

For homelab deployments, place ReTrack behind a TLS reverse proxy (Caddy, Nginx Proxy Manager, or Traefik) and/or access it over a private VPN (WireGuard / Tailscale).

---

## Tech Stack, API & Project Structure

| Layer | Technologies |
|---|---|
| **Backend** | Node.js 20, Express.js, Multer, SQLite3 |
| **Frontend & Mobile** | HTML5, Tailwind CSS, Vanilla JavaScript, IndexedDB, Capacitor 6 (Android) |
| **Client-Side Libraries** | `jsQR` (QR isolation), `html5-qrcode` (camera scanner), `tesseract.js` (OCR), `qrcode.js` (fallback generator) |

Core REST endpoints exposed by `server.js`:
- `GET /api/ping` — Connectivity check
- `GET / POST /api/returns`, `PUT /api/returns/:id/status`, `PUT /api/returns/:id/privacy`, `POST /api/returns/:id/receipt`, `DELETE /api/returns/:id`
- `GET / PUT /api/settings`, `POST /api/cleanup/preview`, `POST /api/cleanup/run`, `POST /api/webhook/test`
- `GET /api/backup/export`, `POST /api/backup/restore`

```text
ReTrack/
├── .github/workflows/
│   ├── build-apk.yml       # Automated Capacitor Android APK build & GitHub Release
│   └── docker-publish.yml  # Automated Docker image build & push to GHCR
├── public/                 # Static PWA frontend & Capacitor webDir
│   ├── index.html          # Dark-mode UI (Tailwind CSS, DE/EN)
│   ├── app.js              # Dual-mode storage, i18n, QR isolation, scanner & OCR
│   ├── manifest.json       # Web App Manifest (including Web-Share-Target)
│   ├── sw.js               # Service Worker & Share-Target interceptor
│   ├── icon-192.png        # App icon (192x192)
│   └── icon-512.png        # High-res app icon (512x512)
├── docs/screenshots/       # English README screenshots
├── server.js               # Express & SQLite backend (uploads, cleanup, webhooks, backup)
├── capacitor.config.json   # Capacitor Android configuration
├── Dockerfile
├── docker-compose.yml
└── package.json
```

---

## Contributing & License

Contributions, bug reports, and pull requests are welcome via [GitHub Issues](https://github.com/grosserlacher/retrack/issues).

This project is licensed under the [MIT License](LICENSE).
