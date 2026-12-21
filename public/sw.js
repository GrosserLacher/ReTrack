const CACHE_NAME = 'retrack-share-v1';

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Web-Share-Target POST abfangen und Bild/Text lokal für die App bereitstellen
    if (event.request.method === 'POST' && url.pathname === '/share-target') {
        event.respondWith((async () => {
            try {
                const formData = await event.request.formData();
                const file = formData.get('shared_image');
                const sharedParts = [
                    formData.get('title'),
                    formData.get('text'),
                    formData.get('url')
                ].map(v => (typeof v === 'string' ? v.trim() : '')).filter(Boolean);
                const sharedText = Array.from(new Set(sharedParts)).join('\n');

                const cache = await caches.open(CACHE_NAME);
                await Promise.all([
                    cache.delete('/shared-image'),
                    cache.delete('/shared-text')
                ]);

                if (file && typeof file !== 'string' && file.size > 0) {
                    const mimeType = (file.type && file.type.toLowerCase().startsWith('image/'))
                        ? file.type
                        : 'image/png';
                    await cache.put('/shared-image', new Response(file, {
                        headers: { 'Content-Type': mimeType }
                    }));
                }
                if (sharedText) {
                    await cache.put('/shared-text', new Response(sharedText, {
                        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
                    }));
                }
                return Response.redirect('/?shared=1', 303);
            } catch (err) {
                return Response.redirect('/', 303);
            }
        })());
    }
});
