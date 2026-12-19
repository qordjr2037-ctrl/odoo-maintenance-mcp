async function jsonRpc(url, service, method, args) {
  const endpoint = `${url.replace(/\/+$/, '')}/jsonrpc`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      method: 'call',
      params: { service, method, args },
      id: Date.now()
    })
  });
  if (!res.ok) {
    throw new Error(`Odoo HTTP ${res.status}: ${await res.text()}`);
  }
  const data = await res.json();
  if (data.error) {
    const msg = data.error.data?.message || data.error.message || JSON.stringify(data.error);
    throw new Error(`Odoo JSON-RPC error: ${msg}`);
  }
  return data.result;
}

export function getOdooConfig(overrides = {}) {
  const url = overrides.url || process.env.ODOO_URL || '';
  const db = overrides.db || process.env.ODOO_DB || '';
  const user = overrides.user || process.env.ODOO_USER || '';
  const apiKey = overrides.apiKey || process.env.ODOO_API_KEY || process.env.ODOO_PASSWORD || '';
  return { url, db, user, apiKey, configured: Boolean(url && db && user && apiKey) };
}

export async function authenticate(cfg) {
  const uid = await jsonRpc(cfg.url, 'common', 'authenticate', [cfg.db, cfg.user, cfg.apiKey, {}]);
  if (!uid) {
    throw new Error('Odoo authentication failed (check ODOO_URL, ODOO_DB, ODOO_USER, ODOO_API_KEY)');
  }
  return uid;
}

export async function listMaintenanceRequests({ limit = 20, priority = '', openOnly = true } = {}) {
  const cfg = getOdooConfig();
  if (!cfg.configured) {
    return {
      connected: false,
      message: 'Odoo credentials not set. Set ODOO_URL, ODOO_DB, ODOO_USER, ODOO_API_KEY to query live maintenance.request records.',
      required_env: ['ODOO_URL', 'ODOO_DB', 'ODOO_USER', 'ODOO_API_KEY']
    };
  }
  const uid = await authenticate(cfg);
  const domain = [];
  if (openOnly) domain.push(['stage_id.done', '=', false]);
  if (priority) domain.push(['priority', '=', String(priority)]);
  const fields = ['id', 'name', 'priority', 'stage_id', 'equipment_id', 'request_date', 'schedule_date', 'maintenance_type'];
  const records = await jsonRpc(cfg.url, 'object', 'execute_kw', [
    cfg.db,
    uid,
    cfg.apiKey,
    'maintenance.request',
    'search_read',
    [domain],
    { fields, limit: Math.min(Math.max(Number(limit) || 20, 1), 100), order: 'priority desc, id desc' }
  ]);
  return { connected: true, count: records.length, records };
}

export async function createMaintenanceRequest({ name, description = '', priority = '1', equipmentId = null }) {
  const cfg = getOdooConfig();
  if (!cfg.configured) {
    return {
      connected: false,
      message: 'Odoo credentials not set. Provide ODOO_URL, ODOO_DB, ODOO_USER, ODOO_API_KEY to create live records.',
      would_create: { model: 'maintenance.request', name, description, priority, equipment_id: equipmentId }
    };
  }
  const uid = await authenticate(cfg);
  const vals = { name: String(name), description: String(description || ''), priority: String(priority || '1') };
  if (equipmentId) vals.equipment_id = Number(equipmentId);
  const id = await jsonRpc(cfg.url, 'object', 'execute_kw', [
    cfg.db,
    uid,
    cfg.apiKey,
    'maintenance.request',
    'create',
    [vals]
  ]);
  return { connected: true, created_id: id, model: 'maintenance.request', values: vals };
}
