// temporary probe: serves one raw template page so its Arabic can be inspected
const TEMPLATE =
  "https://media.base44.com/files/public/6a5cef68337f5303ffc014f5/248622c66__merged.html";

const NAME_RUN = "t m0 x5b h4 y1f ff3 fs0 fc0 sc0 ls3 ws0";

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const page = q.get("page") || "pf2";
  const html = await (await fetch(TEMPLATE)).text();
  const parts = html.split(/(<div id="pf[12]")/);
  const head = parts[0];
  const p1 = (parts[1] || "") + (parts[2] || "");
  const p2 = (parts[3] || "") + (parts[4] || "");
  let body = page === "pf1" ? p1 : p2;

  // blank the baked Warda first-party run
  body = body.replace(
    new RegExp('(<div class="' + NAME_RUN + '"[^>]*>)[\\s\\S]*?(</div>)'),
    "$1$2"
  );

  if (q.get("box")) {
    body = body.replace(
      /(<div class="pc[^"]*">)/,
      `$1<div style="position:absolute;left:230.2px;top:328.9px;width:250.7px;height:40px;background:rgba(0,0,255,0.45);z-index:99999"></div>`
    );
  }

  if (q.get("text")) {
    body = body.replace(
      /(<div class="pc[^"]*">)/,
      `$1<div style="position:absolute;left:230.2px;top:328.9px;width:250.7px;height:40px;line-height:40px;text-align:right;white-space:nowrap;direction:rtl;unicode-bidi:isolate;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:12.4px;color:#000;z-index:99999">${q.get("text")}</div>`
    );
  }

  const css = `<style>
body{background:#fff!important;margin:0}
#sidebar{display:none!important}
#page-container{position:relative!important;left:0!important;top:0!important;width:893px!important}
.pf{position:relative!important;margin:0!important;transform:none!important;zoom:1!important}
.pc{display:block!important;opacity:1!important}
.loading-indicator{display:none!important}
${q.get("zoom") ? "#pf1 .pc{transform:matrix(4,0,0,4,0,-1290)!important}#pf1{height:300px!important;overflow:hidden!important}body{width:3400px!important}" : ""}
</style>`;
  const out = head.replace("</head>", css + "</head>") + body + "</body></html>";
  return new Response(out, { headers: { "Content-Type": "text/html; charset=utf-8" } });
});