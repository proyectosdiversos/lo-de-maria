// Crea el cobro en Mercado Pago. El precio se lee SIEMPRE de la ficha
// del producto, nunca de lo que manda el navegador.
const responder = (datos, status = 200) =>
  new Response(JSON.stringify(datos), { status, headers: { 'Content-Type': 'application/json' } });

const campo = (texto, nombre) => {
  const m = texto.match(new RegExp('^' + nombre + ':[ \\t]*(.*)$', 'm'));
  return m ? m[1].trim().replace(/^["']|["']$/g, '') : '';
};

export async function onRequestPost({ request, env }) {
  try {
    const { items } = await request.json();
    if (!Array.isArray(items) || !items.length || items.length > 40)
      return responder({ error: 'La bolsa está vacía o tiene demasiados productos.' }, 400);

    const origen = new URL(request.url).origin;
    const productos = [];

    for (const item of items) {
      const archivo = String(item.archivo || '');
      const cantidad = Number(item.cantidad);
      if (!/^\d+-[^\/\\?#%]+\.ya?ml$/.test(archivo) || !Number.isInteger(cantidad) || cantidad < 1 || cantidad > 100)
        return responder({ error: 'Hay un producto no válido. Vaciá la bolsa y volvé a cargarlo.' }, 400);

      const ficha = await env.ASSETS.fetch(origen + '/data/productos/' + encodeURIComponent(archivo));
      const texto = ficha.ok ? await ficha.text() : '';
      const nombre = campo(texto, 'nombre');
      const precio = Number(campo(texto, 'precio'));
      if (!nombre) return responder({ error: 'No encontramos uno de los productos.' }, 400);
      if (!(precio > 0))
        return responder({ error: nombre + ' todavía no tiene precio confirmado. Quitalo de la bolsa o consultanos.' }, 400);

      productos.push({ title: nombre, unit_price: precio, quantity: cantidad, currency_id: 'ARS' });
    }

    const respuesta = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: productos,
        back_urls: {
          success: origen + '/exito.html',
          failure: origen + '/fallo.html',
          pending: origen + '/pendiente.html'
        },
        auto_return: 'approved',
        external_reference: `pedido-${Date.now()}`
      })
    });
    const datos = await respuesta.json();
    if (!respuesta.ok || !datos.init_point)
      return responder({ error: 'Mercado Pago no respondió bien. Probá de nuevo en un rato.' }, 502);

    return responder({ init_point: datos.init_point });
  } catch (e) {
    return responder({ error: 'No pudimos iniciar el pago.' }, 500);
  }
}
