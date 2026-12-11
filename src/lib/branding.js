// Branding / template substitution — single source of truth for the {{TOKEN}}
// placeholders in served HTML. Pages stay static files; the server (and tests)
// render them through buildTokens()/render() so branding, the header tagline
// and map tile configuration are per-deployment config instead of hardcoded.
const APP_VERSION = require('../../package.json').version;

// Basemap config for every Leaflet map. Default stays the keyless Carto dark
// theme; deployments can point at any XYZ provider. A `{key}` placeholder in
// MAP_TILE_URL is replaced server-side with MAP_TILE_API_KEY so the key stays
// out of Git — but it IS shipped to browsers (in the page's MAP_TILES config
// and every tile request; Leaflet fetches tiles directly). Use a browser-safe
// basemaps key (e.g. a free CARTO Basemaps key, rate-limited and meant to be
// public), never a privileged credential.
function mapTileConfig(env = process.env) {
  const url = (env.MAP_TILE_URL || 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png')
    .replace('{key}', env.MAP_TILE_API_KEY || '');
  const maxZoom = parseInt(env.MAP_TILE_MAX_ZOOM, 10);
  return {
    url,
    subdomains: env.MAP_TILE_SUBDOMAINS || 'abcd',
    attribution: env.MAP_TILE_ATTRIBUTION || '&copy; OpenStreetMap contributors &copy; CARTO',
    maxZoom: Number.isFinite(maxZoom) ? maxZoom : 19,
  };
}

function buildTokens(env = process.env) {
  const BRAND_NAME   = env.BRAND_NAME   || 'radar';
  const BRAND_DOMAIN = env.BRAND_DOMAIN || '';            // e.g. "example.com"; empty = name only
  const PARENT_URL   = env.PARENT_LINK_URL   || '';        // e.g. "https://example.com"; empty = hide link
  const PARENT_LABEL = env.PARENT_LINK_LABEL || '← Home';

  const BRAND_TITLE  = BRAND_DOMAIN ? `${BRAND_NAME} · ${BRAND_DOMAIN}` : BRAND_NAME;
  const BRAND_HOST   = BRAND_DOMAIN ? `${BRAND_NAME}.${BRAND_DOMAIN}` : BRAND_NAME;
  const BRAND_HEADER = BRAND_DOMAIN
    ? `<span id="brand-radar">${BRAND_NAME}</span><span id="brand-sep">/</span><span id="brand-domain">${BRAND_DOMAIN}</span>`
    : `<span id="brand-radar">${BRAND_NAME}</span>`;
  const PARENT_LINK = PARENT_URL
    ? `<a class="hide-narrow" href="${PARENT_URL}" target="_blank" style="font-size:12px;color:var(--muted);text-decoration:none" onmouseover="this.style.color='var(--blue-lt)'" onmouseout="this.style.color='var(--muted)'">${PARENT_LABEL}</a>
    <span class="hide-narrow" style="color:var(--border);font-size:12px">|</span>`
    : '';
  const PARENT_LINK_FEEDER = PARENT_URL
    ? `<a class="back-link hide-narrow" href="${PARENT_URL}" target="_blank">${PARENT_LABEL}</a>`
    : '';
  const PARENT_LINK_MOBILE = PARENT_URL
    ? `<a href="${PARENT_URL}" target="_blank" rel="noopener">${PARENT_LABEL}</a>`
    : '';

  return {
    '{{BRAND_TITLE}}':  BRAND_TITLE,
    '{{BRAND_NAME}}':   BRAND_NAME,
    '{{BRAND_HOST}}':   BRAND_HOST,
    '{{BRAND_HEADER}}': BRAND_HEADER,
    '{{PARENT_LINK}}':  PARENT_LINK,
    '{{PARENT_LINK_MOBILE}}': PARENT_LINK_MOBILE,
    '{{PARENT_LINK_FEEDER}}': PARENT_LINK_FEEDER,
    '{{VERSION}}':      APP_VERSION,
    '{{GRAFANA_URL}}':    env.GRAFANA_URL || '#',
    '{{PROMETHEUS_URL}}':  env.PROMETHEUS_URL || '#',
    '{{INFLUXDB_URL}}':    env.INFLUXDB_URL || '#',
    // Header tagline — was a hardcoded location string; deployment-specific
    // text (e.g. "Live over Springfield") comes from HEADER_TAGLINE.
    '{{HEADER_TAGLINE}}': env.HEADER_TAGLINE || 'Live',
    '{{MAP_TILE_CONFIG}}': JSON.stringify(mapTileConfig(env)),
  };
}

function render(html, tokens) {
  for (const [tok, val] of Object.entries(tokens)) html = html.split(tok).join(val);
  return html;
}

module.exports = { buildTokens, mapTileConfig, render, APP_VERSION };
