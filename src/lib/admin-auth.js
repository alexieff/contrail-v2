// Stateless admin session cookies, format `exp.hmac`: the unix expiry is part
// of the HMAC-signed payload, so the SERVER rejects a replayed cookie after it
// expires — the browser's Max-Age is advisory only and a copied cookie would
// otherwise authenticate forever. The HMAC key is the admin token itself, so
// rotating ADMIN_TOKEN invalidates every issued cookie with no session store.
const crypto = require('crypto');

// Constant-time equality over sha256 digests (also hides length differences).
function timingEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function cookieValue(token, exp) {
  return `${exp}.${crypto.createHmac('sha256', token).update(`admin-session.${exp}`).digest('hex')}`;
}

function issueCookie(token, maxAgeSec) {
  return cookieValue(token, Math.floor(Date.now() / 1000) + maxAgeSec);
}

function verifyCookie(token, value, now = Math.floor(Date.now() / 1000)) {
  if (typeof value !== 'string') return false;
  const dot = value.indexOf('.');
  if (dot < 1) return false;
  const exp = Number(value.slice(0, dot));
  if (!Number.isSafeInteger(exp) || exp <= now) return false;
  return timingEqual(value, cookieValue(token, exp));
}

module.exports = { timingEqual, issueCookie, verifyCookie };
