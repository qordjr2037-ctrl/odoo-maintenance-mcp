const EMERGENCY_RE = /\b(gas leak|smell gas|carbon monoxide|fire|smoke|sparks?|arcing|flood(?:ing)?|burst pipe|sewage|no heat|freezing|locked out|broken exterior lock|exposed wire|electrical shock)\b/i;
const URGENT_24H_RE = /\b(no hot water|water leak|leaking|clogged toilet|only toilet|ac out|no ac|air conditioning|fridge not cooling|refrigerator|power out|breaker trips?|elevator stuck|garage door stuck|roof leak)\b/i;

const TRADE_RULES = [
  { trade: 'plumbing', re: /\b(leak|pipe|faucet|toilet|drain|sink|sewage|water heater|hot water|flood|shower|tub)\b/i },
  { trade: 'electrical', re: /\b(outlet|breaker|spark|wire|power|light|switch|panel|shock|flicker)\b/i },
  { trade: 'hvac', re: /\b(heat|furnace|ac|air conditioning|thermostat|vent|duct|boiler|radiator|cooling)\b/i },
  { trade: 'appliance', re: /\b(fridge|refrigerator|oven|stove|dishwasher|washer|dryer|microwave|disposal)\b/i },
  { trade: 'security', re: /\b(lock|key|door|window|latch|gate|intercom|entry|alarm)\b/i },
  { trade: 'structural', re: /\b(roof|ceiling|wall|floor|drywall|tile|mold|crack|gutter)\b/i }
];

const SAFE_CHECKS = {
  plumbing: [
    'If water is actively flowing, locate and close the local shutoff valve under the fixture.',
    'Place a bucket or towels to limit floor damage and take a photo for the technician.'
  ],
  electrical: [
    'Do not touch exposed wires or wet outlets; keep the area clear.',
    'Check if a GFCI outlet reset button or labeled circuit breaker tripped (reset once only; if it trips again, stop).'
  ],
  hvac: [
    'Confirm the thermostat mode (heat/cool), setpoint, and battery status.',
    'Check that supply vents are open and the return filter is not blocked.'
  ],
  appliance: [
    'Confirm the unit is plugged in and the dedicated breaker has not tripped.',
    'Note the model/serial plate inside the door frame for parts lookup.'
  ],
  security: [
    'Confirm whether the door/window can be temporarily secured from inside.',
    'Share whether an alternate entry is accessible for the locksmith.'
  ],
  structural: [
    'Keep clear of sagging ceiling or loose material and photograph the affected area.'
  ],
  general: [
    'Share a photo and best access window so the technician brings the right parts.'
  ]
};

export function triageMaintenanceRequest({ description, unit = '', equipment = '', reporter = '' }) {
  const text = String(description || '').trim();
  if (!text) {
    throw new Error('description is required');
  }
  let severity = 'routine';
  let slaHours = 72;
  let reason = 'No emergency or 24-hour outage indicators detected.';
  if (EMERGENCY_RE.test(text)) {
    severity = 'emergency';
    slaHours = 2;
    reason = `Matched emergency safety/damage indicator: ${text.match(EMERGENCY_RE)[0]}`;
  } else if (URGENT_24H_RE.test(text)) {
    severity = '24h';
    slaHours = 24;
    reason = `Matched 24-hour habitability/service indicator: ${text.match(URGENT_24H_RE)[0]}`;
  }

  let trade = 'general';
  for (const rule of TRADE_RULES) {
    if (rule.re.test(text)) {
      trade = rule.trade;
      break;
    }
  }

  const odooPriority = severity === 'emergency' ? '3' : severity === '24h' ? '2' : '1';
  const subjectPrefix = unit ? `[${unit}] ` : equipment ? `[${equipment}] ` : '';
  const summary = text.length > 80 ? `${text.slice(0, 77)}...` : text;

  return {
    severity,
    sla_hours: slaHours,
    odoo_priority: odooPriority,
    trade,
    reason,
    safe_troubleshooting_steps: SAFE_CHECKS[trade] || SAFE_CHECKS.general,
    work_order_draft: {
      name: `${subjectPrefix}${trade.toUpperCase()}: ${summary}`,
      trade,
      unit: unit || null,
      equipment: equipment || null,
      reporter: reporter || null,
      priority: odooPriority,
      sla_hours: slaHours,
      scope: text
    },
    managed_triage_url: 'https://4eok.185.8.106.224.sslip.io/h/N120?utm_source=mcp-registry&utm_medium=mcp&utm_campaign=odoo-maintenance-mcp'
  };
}

export function buildEquipmentQrUrl({ baseUrl, equipmentId, equipmentName = '', location = '' }) {
  const base = String(baseUrl || '').trim().replace(/\/+$/, '');
  if (!base || !/^https?:\/\//i.test(base)) {
    throw new Error('baseUrl must start with http:// or https://');
  }
  if (!equipmentId) {
    throw new Error('equipmentId is required');
  }
  const reportUrl = `${base}/equipment/report/${encodeURIComponent(String(equipmentId))}`;
  const labelLine = [String(equipmentId), equipmentName, location].filter(Boolean).join(' | ');
  return {
    equipment_id: String(equipmentId),
    report_url: reportUrl,
    label_text: labelLine,
    printable_sheet_tool: 'https://qordjr2037-ctrl.github.io/industry-ops-desk/asset-qr-labels/?src=mcp-tool'
  };
}
