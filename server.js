const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const multer = require('multer');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DATA_DIR = path.join(__dirname, 'data');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Device-User");
    if (req.method === "OPTIONS") return res.sendStatus(200);
    next();
});

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(UPLOADS_DIR));

const db = new sqlite3.Database(path.join(DATA_DIR, 'returns.db'));

const dbAll = (sql, params = []) => new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
});
const dbGet = (sql, params = []) => new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
});
const dbRun = (sql, params = []) => new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
        if (err) reject(err);
        else resolve({ lastID: this.lastID, changes: this.changes });
    });
});

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS returns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        item_name TEXT,
        platform TEXT,
        qr_data TEXT,
        qr_image_path TEXT,
        original_image_path TEXT,
        receipt_path TEXT,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        completed_at DATETIME,
        device_user TEXT DEFAULT 'Standard',
        is_private INTEGER DEFAULT 0
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`);

    db.all("PRAGMA table_info(returns)", (err, columns) => {
        if (err) return;
        const colNames = columns.map(c => c.name);
        if (!colNames.includes('device_user')) db.run("ALTER TABLE returns ADD COLUMN device_user TEXT DEFAULT 'Standard'");
        if (!colNames.includes('is_private')) db.run("ALTER TABLE returns ADD COLUMN is_private INTEGER DEFAULT 0");
    });
});

const MIME_TO_EXT = {
    'image/jpeg': '.jpg',
    'image/jpg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
    'image/heic': '.heic',
    'image/heif': '.heif'
};

const EXT_TO_MIME = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.heic': 'image/heic',
    '.heif': 'image/heif'
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOADS_DIR),
    filename: (req, file, cb) => {
        const mimeExt = MIME_TO_EXT[(file.mimetype || '').toLowerCase()];
        const origExt = path.extname(file.originalname || '').toLowerCase();
        const ext = mimeExt || (EXT_TO_MIME[origExt] ? origExt : '.png');
        cb(null, crypto.randomBytes(16).toString('hex') + ext);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 20 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype && file.mimetype.toLowerCase().startsWith('image/')) {
            return cb(null, true);
        }
        cb(new Error('Only image uploads are allowed'));
    }
});

function getDeviceUser(req) {
    return req.headers['x-device-user'] || 'Standard';
}

function toStoredUploadPath(file) {
    if (!file) return null;
    return 'uploads/' + path.basename(file.filename || file.path);
}

function resolveUploadPath(storedPath) {
    if (!storedPath || typeof storedPath !== 'string') return null;
    if (storedPath.startsWith('data:') || storedPath.startsWith('http://') || storedPath.startsWith('https://')) {
        return null;
    }
    const resolved = path.resolve(__dirname, storedPath.replace(/^\/+/, ''));
    const uploadsPrefix = path.resolve(UPLOADS_DIR) + path.sep;
    if (!resolved.startsWith(uploadsPrefix)) return null;
    return resolved;
}

function safeUnlink(storedPath) {
    const resolved = resolveUploadPath(storedPath);
    if (!resolved) return;
    try {
        if (fs.existsSync(resolved)) fs.unlinkSync(resolved);
    } catch (e) {
        console.error('Failed to delete file:', resolved, e.message);
    }
}

function deleteRowFiles(row) {
    if (!row) return;
    const paths = new Set([row.qr_image_path, row.original_image_path, row.receipt_path].filter(Boolean));
    paths.forEach(p => safeUnlink(p));
}

function filePathToDataUrl(storedPath) {
    if (!storedPath) return null;
    if (storedPath.startsWith('data:')) return storedPath;
    const resolved = resolveUploadPath(storedPath);
    if (!resolved || !fs.existsSync(resolved)) return null;
    try {
        const ext = path.extname(resolved).toLowerCase();
        const mime = EXT_TO_MIME[ext] || 'image/png';
        const data = fs.readFileSync(resolved).toString('base64');
        return `data:${mime};base64,${data}`;
    } catch (e) {
        return null;
    }
}

function dataUrlToUploadPath(value) {
    if (!value || typeof value !== 'string') return null;
    const match = value.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    if (!match) {
        const resolved = resolveUploadPath(value);
        return resolved && fs.existsSync(resolved) ? 'uploads/' + path.basename(resolved) : null;
    }
    const mime = match[1].toLowerCase();
    const ext = MIME_TO_EXT[mime] || '.png';
    const filename = crypto.randomBytes(16).toString('hex') + ext;
    const destPath = path.join(UPLOADS_DIR, filename);
    fs.writeFileSync(destPath, Buffer.from(match[2], 'base64'));
    return 'uploads/' + filename;
}

function parseSqliteDate(str) {
    if (!str) return NaN;
    const normalized = str.includes('T') ? str : str.replace(' ', 'T') + 'Z';
    return Date.parse(normalized);
}

async function getAllSettings() {
    const rows = await dbAll(`SELECT * FROM settings`);
    const settings = {};
    rows.forEach(r => { settings[r.key] = r.value; });
    return settings;
}

async function runCleanup({ days, mode, dryRun, user = null }) {
    const retentionDays = Math.max(1, parseInt(days, 10) || 90);
    const cutoffMs = Date.now() - retentionDays * 86400000;
    const cleanupMode = mode === 'delete_all' ? 'delete_all' : 'files_only';

    const rows = user !== null
        ? await dbAll(`SELECT * FROM returns WHERE status = 'completed' AND (is_private = 0 OR is_private IS NULL OR device_user = ?)`, [user])
        : await dbAll(`SELECT * FROM returns WHERE status = 'completed'`);

    const expired = rows.filter(r => {
        const dt = parseSqliteDate(r.completed_at || r.created_at);
        if (isNaN(dt) || dt > cutoffMs) return false;
        if (cleanupMode === 'files_only') {
            return Boolean(r.qr_image_path || r.original_image_path || r.receipt_path);
        }
        return true;
    });

    if (dryRun || expired.length === 0) {
        return { count: expired.length };
    }

    for (const row of expired) {
        deleteRowFiles(row);
        if (cleanupMode === 'delete_all') {
            await dbRun(`DELETE FROM returns WHERE id = ?`, [row.id]);
        } else {
            await dbRun(`UPDATE returns SET qr_image_path = NULL, original_image_path = NULL, receipt_path = NULL WHERE id = ?`, [row.id]);
        }
    }

    return { count: expired.length };
}

async function sendWebhookMessage(rawUrl, title, message) {
    let parsed;
    try {
        parsed = new URL(rawUrl);
    } catch (e) {
        throw new Error('Invalid webhook URL');
    }
    if (!['http:', 'https:'].includes(parsed.protocol)) {
        throw new Error('Webhook URL must use http or https');
    }

    const lower = rawUrl.toLowerCase();
    let options;

    if (lower.includes('discord.com/api/webhooks') || lower.includes('discordapp.com/api/webhooks')) {
        options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: `**${title}**\n${message}` })
        };
    } else if (lower.includes('/message?token=') || lower.includes('gotify')) {
        options = {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, message, priority: 5 })
        };
    } else {
        options = {
            method: 'POST',
            headers: { 'Title': title, 'Content-Type': 'text/plain; charset=utf-8' },
            body: message
        };
    }

    const res = await fetch(rawUrl, options);
    if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
    }
}

async function runScheduledJobs() {
    try {
        const s = await getAllSettings();

        if (s.cleanup_enabled === 'true') {
            await runCleanup({
                days: s.cleanup_days || '90',
                mode: s.cleanup_mode || 'files_only',
                dryRun: false
            });
        }

        if (s.webhook_enabled === 'true' && s.webhook_url) {
            const today = new Date().toISOString().slice(0, 10);
            if (s.webhook_last_sent_date !== today) {
                const warnDays = Math.max(1, parseInt(s.webhook_days, 10) || 10);
                const cutoffMs = Date.now() - warnDays * 86400000;
                const pending = await dbAll(`SELECT item_name, platform, created_at FROM returns WHERE status = 'pending' OR status IS NULL`);
                const overdue = pending.filter(r => {
                    const dt = parseSqliteDate(r.created_at);
                    return !isNaN(dt) && dt <= cutoffMs;
                });

                if (overdue.length > 0) {
                    const list = overdue.slice(0, 5).map(r => `- ${r.item_name || 'Retoure'} (${r.platform || 'Unbekannt'})`).join('\n');
                    const extra = overdue.length > 5 ? `\n... +${overdue.length - 5} weitere` : '';
                    await sendWebhookMessage(
                        s.webhook_url,
                        `ReTrack: ${overdue.length} offene Retoure(n) älter als ${warnDays} Tage`,
                        `${list}${extra}`
                    );
                    await dbRun(
                        `INSERT INTO settings (key, value) VALUES ('webhook_last_sent_date', ?) ON CONFLICT(key) DO UPDATE SET value = ?`,
                        [today, today]
                    );
                }
            }
        }
    } catch (e) {
        console.error('Scheduled job error:', e.message);
    }
}

app.get('/api/ping', (req, res) => {
    res.json({ status: 'ok' });
});

app.get('/api/returns', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const rows = await dbAll(
            `SELECT * FROM returns WHERE is_private = 0 OR is_private IS NULL OR device_user = ? ORDER BY id DESC`,
            [user]
        );
        res.json(rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/returns', upload.fields([{ name: 'qr_image', maxCount: 1 }, { name: 'original_image', maxCount: 1 }]), async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const { item_name, platform, qr_data, is_private } = req.body;
        const qrPath = req.files && req.files['qr_image'] ? toStoredUploadPath(req.files['qr_image'][0]) : null;
        const origPath = req.files && req.files['original_image'] ? toStoredUploadPath(req.files['original_image'][0]) : null;
        const isPriv = is_private === 'true' || is_private === '1' || is_private === true ? 1 : 0;

        const result = await dbRun(
            `INSERT INTO returns (item_name, platform, qr_data, qr_image_path, original_image_path, device_user, is_private) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [item_name, platform, qr_data, qrPath, origPath, user, isPriv]
        );
        res.json({ id: result.lastID });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/returns/:id/privacy', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const { is_private } = req.body;
        const result = await dbRun(
            `UPDATE returns SET is_private = ? WHERE id = ? AND (device_user = ? OR device_user IS NULL)`,
            [is_private ? 1 : 0, req.params.id, user]
        );
        res.json({ success: result.changes > 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/returns/:id/receipt', upload.single('receipt'), async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const receiptPath = req.file ? toStoredUploadPath(req.file) : null;
        const qrData = req.body.qr_data || null;

        const existing = await dbGet(
            `SELECT id, receipt_path FROM returns WHERE id = ? AND (is_private = 0 OR is_private IS NULL OR device_user = ?)`,
            [req.params.id, user]
        );
        if (!existing) {
            if (receiptPath) safeUnlink(receiptPath);
            return res.status(404).json({ error: 'Return not found or access denied' });
        }

        if (existing.receipt_path && receiptPath && existing.receipt_path !== receiptPath) {
            safeUnlink(existing.receipt_path);
        }

        await dbRun(
            `UPDATE returns SET receipt_path = ?, status = 'completed', completed_at = CURRENT_TIMESTAMP WHERE id = ?`,
            [receiptPath, existing.id]
        );
        if (qrData) {
            await dbRun(`UPDATE returns SET qr_data = ? WHERE id = ?`, [qrData, existing.id]);
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/returns/:id/status', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const status = req.body.status === 'completed' ? 'completed' : 'pending';
        const completedAt = status === 'completed' ? new Date().toISOString() : null;
        const result = await dbRun(
            `UPDATE returns SET status = ?, completed_at = ? WHERE id = ? AND (is_private = 0 OR is_private IS NULL OR device_user = ?)`,
            [status, completedAt, req.params.id, user]
        );
        res.json({ success: result.changes > 0 });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/returns/:id', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const row = await dbGet(
            `SELECT * FROM returns WHERE id = ? AND (is_private = 0 OR is_private IS NULL OR device_user = ?)`,
            [req.params.id, user]
        );
        if (!row) return res.json({ success: false });

        deleteRowFiles(row);
        await dbRun(`DELETE FROM returns WHERE id = ?`, [row.id]);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/settings', async (req, res) => {
    try {
        res.json(await getAllSettings());
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/settings', async (req, res) => {
    try {
        const keys = Object.keys(req.body || {});
        for (const k of keys) {
            const val = String(req.body[k] ?? '');
            await dbRun(
                `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?`,
                [k, val, val]
            );
        }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/cleanup/preview', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const { days, mode } = req.body || {};
        res.json(await runCleanup({ days, mode, dryRun: true, user }));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/cleanup/run', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const { days, mode } = req.body || {};
        res.json(await runCleanup({ days, mode, dryRun: false, user }));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/webhook/test', async (req, res) => {
    try {
        const { url } = req.body || {};
        if (!url) return res.status(400).json({ error: 'Missing webhook URL' });
        await sendWebhookMessage(url, 'ReTrack Test', 'ReTrack webhook test notification successful.');
        res.json({ success: true });
    } catch (err) {
        res.status(502).json({ error: err.message });
    }
});

app.get('/api/backup/export', async (req, res) => {
    try {
        const user = getDeviceUser(req);
        const settings = await getAllSettings();
        const rows = await dbAll(
            `SELECT * FROM returns WHERE is_private = 0 OR is_private IS NULL OR device_user = ? ORDER BY id ASC`,
            [user]
        );
        const returnsWithImages = rows.map(r => ({
            ...r,
            qr_image_path: filePathToDataUrl(r.qr_image_path),
            original_image_path: filePathToDataUrl(r.original_image_path),
            receipt_path: filePathToDataUrl(r.receipt_path)
        }));

        const payload = {
            app: 'ReTrack',
            version: 3,
            exported_at: new Date().toISOString(),
            settings,
            returns: returnsWithImages
        };
        const filename = `retrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.send(JSON.stringify(payload, null, 2));
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/backup/restore', async (req, res) => {
    try {
        const payload = req.body;
        if (!payload || typeof payload !== 'object' || !Array.isArray(payload.returns)) {
            return res.status(400).json({ error: 'Invalid backup format' });
        }

        const existingRows = await dbAll(`SELECT qr_image_path, original_image_path, receipt_path FROM returns`);
        existingRows.forEach(deleteRowFiles);
        await dbRun(`DELETE FROM returns`);

        if (payload.settings && typeof payload.settings === 'object') {
            for (const [k, v] of Object.entries(payload.settings)) {
                const val = String(v ?? '');
                await dbRun(
                    `INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = ?`,
                    [k, val, val]
                );
            }
        }

        const user = getDeviceUser(req);
        let count = 0;
        for (const r of payload.returns) {
            const qrPath = dataUrlToUploadPath(r.qr_image_path);
            const origPath = r.original_image_path === r.qr_image_path
                ? qrPath
                : dataUrlToUploadPath(r.original_image_path);
            const receiptPath = dataUrlToUploadPath(r.receipt_path);

            await dbRun(
                `INSERT INTO returns (item_name, platform, qr_data, qr_image_path, original_image_path, receipt_path, status, created_at, completed_at, device_user, is_private)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    r.item_name || '',
                    r.platform || '',
                    r.qr_data || '',
                    qrPath,
                    origPath,
                    receiptPath,
                    r.status === 'completed' ? 'completed' : 'pending',
                    r.created_at || new Date().toISOString().slice(0, 19).replace('T', ' '),
                    r.completed_at || null,
                    r.device_user || user,
                    r.is_private ? 1 : 0
                ]
            );
            count++;
        }

        res.json({ success: true, count });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.use((err, req, res, next) => {
    if (err instanceof multer.MulterError || err.message === 'Only image uploads are allowed') {
        return res.status(400).json({ error: err.message });
    }
    next(err);
});

setInterval(runScheduledJobs, 60 * 60 * 1000);
setTimeout(runScheduledJobs, 30 * 1000);

app.listen(PORT, '0.0.0.0', () => console.log(`ReTrack Server running on port ${PORT}`));
