import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { triageMaintenanceRequest, buildEquipmentQrUrl } from '../lib/triage.js';

test('triage classifies emergency gas leak with 2h SLA', () => {
  const res = triageMaintenanceRequest({ description: 'Strong smell gas near furnace', unit: '1A' });
  assert.equal(res.severity, 'emergency');
  assert.equal(res.sla_hours, 2);
  assert.equal(res.odoo_priority, '3');
  assert.equal(res.trade, 'hvac');
});

test('triage classifies 24h water leak as plumbing', () => {
  const res = triageMaintenanceRequest({ description: 'Water leak under kitchen sink', unit: '4C' });
  assert.equal(res.severity, '24h');
  assert.equal(res.sla_hours, 24);
  assert.equal(res.trade, 'plumbing');
});

test('buildEquipmentQrUrl returns valid report URL', () => {
  const res = buildEquipmentQrUrl({ baseUrl: 'https://erp.example.com/', equipmentId: 'PUMP-07', location: 'Basement' });
  assert.equal(res.report_url, 'https://erp.example.com/equipment/report/PUMP-07');
  assert.match(res.label_text, /PUMP-07/);
});

test('stdio MCP server responds to initialize, tools/list, and tools/call', async () => {
  const child = spawn(process.execPath, ['bin/cli.js'], { stdio: ['pipe', 'pipe', 'pipe'] });
  const responses = [];
  child.stdout.setEncoding('utf8');
  let buf = '';
  child.stdout.on('data', (chunk) => {
    buf += chunk;
    const lines = buf.split('\n');
    buf = lines.pop();
    for (const l of lines) if (l.trim()) responses.push(JSON.parse(l));
  });

  const send = (obj) => child.stdin.write(`${JSON.stringify(obj)}\n`);
  send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } } });
  send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
  send({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'triage_maintenance_request', arguments: { description: 'No hot water in Apt 2B', unit: '2B' } } });
  send({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'odoo_list_maintenance_requests', arguments: { limit: 5 } } });
  child.stdin.end();

  await new Promise((resolve) => child.on('close', resolve));
  assert.equal(responses.length, 4);
  assert.equal(responses[0].result.serverInfo.name, 'odoo-maintenance-mcp');
  assert.equal(responses[1].result.tools.length, 4);
  const triageOut = JSON.parse(responses[2].result.content[0].text);
  assert.equal(triageOut.severity, '24h');
  const listOut = JSON.parse(responses[3].result.content[0].text);
  assert.equal(listOut.connected, false);
});
