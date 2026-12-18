# Vận Mệnh — Official Antigravity Plugin

Zero-install Antigravity plugin connecting directly to the hosted **Vận Mệnh × SOVANA Remote MCP Server** (`https://vanmenh-tuvi.vercel.app/api/mcp`, Streamable HTTP `2025-06-18`) backed by deterministic NASA JPL DE440s ephemeris (`1900–2100`).

## Install in Antigravity

```bash
agy plugin install https://github.com/sovana-lab/vanmenh/tree/main/plugins/vanmenh
```

## Included Capabilities (17 Read-Only Deterministic MCP Tools)

- **Zi Wei Dou Shu & BaZi (6):** `cast_ziwei_bazi_chart` (3 isolated schools: Nam Phái, Toàn Thư, Bắc Phái Phi Tinh), `inspect_ziwei_detail`, `get_grounded_reading`, `rectify_birth_hour`, `sweep_years`, `ask_ziwei_master`
- **Synastry, I Ching, Qi Men & Vietnam GIS/Calendar (6):** `analyze_hop_ban_synastry` (4 modes), `cast_liuyao_iching`, `cast_qimen_chart` (11 intents), `resolve_vietnam_location`, `convert_vietnam_calendar`, `find_auspicious_dates`
- **Western & Vedic Jyotish (5):** `cast_western_natal`, `compute_transits`, `compute_synastry`, `compute_profections`, `cast_vedic_chart`

## Privacy & License

- **Zero Auth & Zero PII Storage:** Stateless HTTPS endpoint; birth inputs are never stored on the server.
- **Web App:** https://vanmenh-tuvi.vercel.app
- **License:** AGPL-3.0-only
