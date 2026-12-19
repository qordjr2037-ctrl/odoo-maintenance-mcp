# odoo-maintenance-mcp

> **Free 5-Second Online Odoo Preventive Maintenance & Work-Order Triage Tool (No Signup):** [Try Free in Browser ->](https://qordjr2037-ctrl.github.io/odoo-maintenance-mcp/?utm_source=gh-readme) | Lightweight **Fiix / UpKeep / AppFolio alternative** for Odoo 17–20 property & facility teams: [Triage 5 Free Requests ($199/mo Pro) ->](https://4eok.185.8.106.224.sslip.io/h/N120?utm_source=gh-readme)


[![Glama MCP Server](https://glama.ai/mcp/servers/@qordjr2037-ctrl/odoo-maintenance-mcp/badges/score.svg)](https://glama.ai/mcp/servers/@qordjr2037-ctrl/odoo-maintenance-mcp)

MCP (Model Context Protocol) server for **Odoo 17–20 Maintenance & Property Work Orders** (`maintenance.request` & `maintenance.equipment`).

Zero runtime dependencies. Works immediately offline for maintenance triage and equipment QR report links, and connects to any live Odoo 17–20 instance via JSON-RPC when credentials are provided.

## One-Click Install (Claude Desktop `.mcpb`)

Download [odoo-maintenance-mcp-1.0.1.mcpb](https://github.com/qordjr2037-ctrl/odoo-maintenance-mcp/releases/download/v1.0.1/odoo-maintenance-mcp-1.0.1.mcpb) and double-click to install in Claude Desktop.

## Tools

| Tool | Description | Needs Odoo? |
|---|---|---|
| `triage_maintenance_request` | Classifies emergency (2h SLA), 24h, or routine (72h SLA), routes by trade, suggests safe tenant checks, and drafts an Odoo work order | No |
| `generate_equipment_qr_report_url` | Builds public QR breakdown-report URLs and printable label payloads for equipment assets | No |
| `odoo_list_maintenance_requests` | Lists open or priority-filtered `maintenance.request` records from Odoo via JSON-RPC | Yes |
| `odoo_create_maintenance_request` | Creates a `maintenance.request` work order in Odoo via JSON-RPC | Yes |

## Quick Start (Claude Desktop / Cursor / VS Code)

```json
{
  "mcpServers": {
    "odoo-maintenance": {
      "command": "npx",
      "args": ["-y", "odoo-maintenance-mcp"],
      "env": {
        "ODOO_URL": "https://your-odoo.example.com",
        "ODOO_DB": "your_db",
        "ODOO_USER": "admin@example.com",
        "ODOO_API_KEY": "your_odoo_api_key"
      }
    }
  }
}
```

Omit `env` to run `triage_maintenance_request` and `generate_equipment_qr_report_url` locally with zero setup.

## Related RentDesk & Odoo Maintenance Tools

- **Managed AI Maintenance Triage (first job free, direct billing):** [RentDesk](https://4eok.185.8.106.224.sslip.io/h/N120?utm_source=github&utm_medium=readme&utm_campaign=odoo-maintenance-mcp)
- **Free Odoo 17–20 App:** [rentdesk-odoo](https://github.com/qordjr2037-ctrl/rentdesk-odoo) (`rentdesk_maintenance`)
- **Free Browser Tool:** [Equipment QR Label Sheet Generator](https://qordjr2037-ctrl.github.io/industry-ops-desk/asset-qr-labels/?src=mcp-readme)

## License

MIT
