export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const { items, cliente } = await request.json();

    const mpPayload = {
      items: items.map(item => ({
        title: item.nombre,
        unit_price: Number(item.precio),
        quantity: Number(item.cantidad),
        currency_id: 'ARS'
      })),
      back_urls: {
        success: "https://proyectosdiversos.github.io/lo-de-maria/exito.html",
        failure: "https://proyectosdiversos.github.io/lo-de-maria/fallo.html",
        pending: "https://proyectosdiversos.github.io/lo-de-maria/pendiente.html"
      },
      auto_return: "approved",
      external_reference: `pedido-${Date.now()}`,
      notification_url: "https://lo-de-maria.pages.dev/api/webhook",
      metadata: {
        cliente: cliente || 'invitado',
        fecha: new Date().toISOString()
      }
    };

    const mpResponse = await fetch('https://api.mercadopago.com/checkout/preferences', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${env.MP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(mpPayload)
    });

    const mpData = await mpResponse.json();

    return new Response(JSON.stringify({ init_point: mpData.init_point }), {
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
