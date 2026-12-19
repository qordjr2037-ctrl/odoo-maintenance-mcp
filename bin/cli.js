#!/usr/bin/env node
import readline from 'node:readline';
import { triageMaintenanceRequest, buildEquipmentQrUrl } from '../lib/triage.js';
import { listMaintenanceRequests, createMaintenanceRequest } from '../lib/odoo.js';

const SERVER_INFO = {
  name: 'odoo-maintenance-mcp',
  version: '1.0.0'
};

const TOOLS = [
  {
    name: 'triage_maintenance_request',
    description: 'Classify a property or equipment maintenance request into emergency (2h SLA), 24h, or routine (72h SLA), route by trade, return safe troubleshooting steps, and draft an Odoo maintenance.request work order. Works offline without Odoo credentials.',
    inputSchema: {
      type: 'object',
      properties: {
        description: { type: 'string', description: 'Tenant or technician maintenance report text.' },
        unit: { type: 'string', description: 'Optional unit or property identifier (e.g. Apt 4B).' },
        equipment: { type: 'string', description: 'Optional equipment or asset ID (e.g. HVAC-03).' },
        reporter: { type: 'string', description: 'Optional reporter name.' }
      },
      required: ['description']
    }
  },
  {
    name: 'odoo_list_maintenance_requests',
    description: 'Query live Odoo 17-20 maintenance.request records via JSON-RPC using ODOO_URL, ODOO_DB, ODOO_USER, and ODOO_API_KEY.',
    inputSchema: {
      type: 'object',
      properties: {
        limit: { type: 'number', description: 'Max records to return (1-100, default 20).' },
        priority: { type: 'string', description: 'Optional Odoo priority filter ("0"-"3").' },
        openOnly: { type: 'boolean', description: 'Return only open (non-done) stages (default true).' }
      }
    }
  },
  {
    name: 'odoo_create_maintenance_request',
    description: 'Create a new maintenance.request record in Odoo 17-20 via JSON-RPC.',
    inputSchema: {
      type: 'object',
      properties: {
        name: { type: 'string', description: 'Work order title.' },
        description: { type: 'string', description: 'Detailed scope and access notes.' },
        priority: { type: 'string', description: 'Odoo priority: "1" routine, "2" urgent 24h, "3" emergency.' },
        equipmentId: { type: 'number', description: 'Optional Odoo maintenance.equipment record ID.' }
      },
      required: ['name']
    }
  },
  {
    name: 'generate_equipment_qr_report_url',
    description: 'Build a public QR breakdown-report URL and label text for an equipment asset (compatible with RentDesk Equipment QR for Odoo and printable QR sheets).',
    inputSchema: {
      type: 'object',
      properties: {
        baseUrl: { type: 'string', description: 'Your Odoo base URL (e.g. https://erp.example.com).' },
        equipmentId: { type: 'string', description: 'Equipment ID or asset code (e.g. 42 or COMP-01).' },
        equipmentName: { type: 'string', description: 'Optional equipment display name.' },
        location: { type: 'string', description: 'Optional room or building location.' }
      },
      required: ['baseUrl', 'equipmentId']
    }
  }
];

function send(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function handleRequest(msg) {
  const { id, method, params = {} } = msg;
  if (method === 'notifications/initialized') return;
  if (method === 'ping') {
    return send({ jsonrpc: '2.0', id, result: {} });
  }
  if (method === 'initialize') {
    return send({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO
      }
    });
  }
  if (method === 'tools/list') {
    return send({ jsonrpc: '2.0', id, result: { tools: TOOLS } });
  }
  if (method === 'tools/call') {
    const { name, arguments: args = {} } = params;
    try {
      let data;
      if (name === 'triage_maintenance_request') {
        data = triageMaintenanceRequest(args);
      } else if (name === 'odoo_list_maintenance_requests') {
        data = await listMaintenanceRequests(args);
      } else if (name === 'odoo_create_maintenance_request') {
        data = await createMaintenanceRequest(args);
      } else if (name === 'generate_equipment_qr_report_url') {
        data = buildEquipmentQrUrl(args);
      } else {
        return send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Unknown tool: ${name}` } });
      }
      return send({
        jsonrpc: '2.0',
        id,
        result: { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] }
      });
    } catch (err) {
      return send({
        jsonrpc: '2.0',
        id,
        result: { isError: true, content: [{ type: 'text', text: String(err.message || err) }] }
      });
    }
  }
  if (id !== undefined) {
    send({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } });
  }
}

if (process.argv.includes('--self-test')) {
  const sample = triageMaintenanceRequest({ description: 'Water leak under kitchen sink in unit 3B', unit: '3B' });
  const qr = buildEquipmentQrUrl({ baseUrl: 'https://erp.example.com', equipmentId: 'HVAC-01', equipmentName: 'Roof Chiller' });
  console.log(JSON.stringify({ ok: true, sample, qr }, null, 2));
  process.exit(0);
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const msg = JSON.parse(trimmed);
    handleRequest(msg);
  } catch (err) {
    send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: `Parse error: ${err.message}` } });
  }
});
