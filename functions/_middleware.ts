/**
 * Cloudflare Pages Middleware — VASTTO 3.0
 * 1. Redirección permanente 301 desde dominio raíz (vastto.com.ar) hacia canónico único (www.vastto.com.ar).
 * 2. Retirada definitiva HTTP 410 Gone para rutas antiguas de afiliados sin equivalencia B2B.
 */

const GONE_PREFIXES = [
  '/auriculares',
  '/celulares',
  '/smartwatch',
  '/guias',
  '/ofertas-tecnologia-argentina',
  '/accesorios',
  '/herramientas',
];

export const onRequest = async (context: { request: Request; next: () => Promise<Response> }) => {
  const url = new URL(context.request.url);

  // 1. Consolidación canónica estricta apex -> www (301)
  if (url.hostname === 'vastto.com.ar') {
    const target = `https://www.vastto.com.ar${url.pathname}${url.search}`;
    return Response.redirect(target, 301);
  }

  // 2. Equivalencia real /sobre-nosotros -> /sobre-mi/ (301)
  if (url.pathname === '/sobre-nosotros' || url.pathname === '/sobre-nosotros/') {
    return Response.redirect(`${url.origin}/sobre-mi/`, 301);
  }

  // 3. Retirada definitiva 410 Gone para páginas de afiliados antiguas sin equivalencia
  const lowerPath = url.pathname.toLowerCase();
  if (GONE_PREFIXES.some((p) => lowerPath === p || lowerPath.startsWith(`${p}/`))) {
    const html = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="robots" content="noindex, nofollow" />
  <title>Contenido retirado (410) | VASTTO</title>
  <style>
    body { margin:0; font-family: system-ui, -apple-system, sans-serif; background:#05070e; color:#f8fafc; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:24px; }
    .box { max-width:560px; background:#0e121b; border:1px solid rgba(255,255,255,0.12); border-radius:16px; padding:32px; text-align:center; }
    h1 { font-size:1.5rem; margin:0 0 12px 0; }
    p { color:#94a3b8; line-height:1.6; margin:0 0 22px 0; }
    .links { display:flex; gap:12px; justify-content:center; flex-wrap:wrap; }
    a { padding:10px 18px; border-radius:8px; text-decoration:none; font-weight:700; font-size:0.9rem; }
    .p { background:#00f0ff; color:#05070e; }
    .s { border:1px solid rgba(255,255,255,0.2); color:#f8fafc; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Esta sección fue retirada definitivamente (410)</h1>
    <p>VASTTO evolucionó hacia un estudio de ingeniería digital, automatización comercial, bots de WhatsApp IA y desarrollo de software para empresas. Las antiguas guías de productos de terceros ya no forman parte del sitio.</p>
    <div class="links">
      <a class="p" href="/servicios/">Ver Servicios B2B</a>
      <a class="s" href="/demos/">Probar Demos Interactivas</a>
    </div>
  </div>
</body>
</html>`;
    return new Response(html, {
      status: 410,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Robots-Tag': 'noindex, nofollow',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  }

  return context.next();
};
