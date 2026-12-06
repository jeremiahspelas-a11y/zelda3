"""Compress a Godot Web binary for static hosts with per-file size limits."""
import gzip
import sys
from pathlib import Path

root = Path(sys.argv[1])
wasm = root / "index.wasm"
compressed = root / "index.wasm.gzip-bin"
compressed.write_bytes(gzip.compress(wasm.read_bytes(), compresslevel=6, mtime=0))
html = root / "index.html"
loader = """<script>
const fetchAsset = window.fetch.bind(window);
window.fetch = async function(resource, options) {
  const url = new URL(resource instanceof Request ? resource.url : resource, location.href);
  if (url.href !== new URL("index.wasm", location.href).href) return fetchAsset(resource, options);
  const response = await fetchAsset("index.wasm.gzip-bin", options);
  if (!response.ok) return response;
  return new Response(response.body.pipeThrough(new DecompressionStream("gzip")),
                      {headers: {"Content-Type": "application/wasm"}});
};
</script>"""
html.write_text(html.read_text().replace("</head>", loader + "</head>", 1))
wasm.unlink()
