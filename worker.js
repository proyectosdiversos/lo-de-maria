import { onRequestPost } from './functions/api/checkout.js';

export default {
  async fetch(request, env) {
    let ruta;
    try { ruta = decodeURIComponent(new URL(request.url).pathname); }
    catch { return new Response('No encontrado', { status: 404 }); }

    // Los archivos y carpetas ocultos nunca se publican
    if (ruta.includes('/.')) return new Response('No encontrado', { status: 404 });

    if (ruta === '/api/checkout') {
      if (request.method !== 'POST') return new Response('Método no permitido', { status: 405 });
      return onRequestPost({ request, env });
    }
    return env.ASSETS.fetch(request);
  }
};
