// Styles for the admin Products page (pages/Admin/ProductsView.jsx). Sky-blue to match the rest of the portals.
export default `
.pv{--pv-line:#ededed;--pv-ink:#111111;--pv-muted:#828282;--pv-accent:#1a1a1a;--pv-accent-soft:#f1f1f1;display:grid;gap:18px}
.pv-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.pv-title{margin:0;font-size:clamp(24px,2.4vw,30px);font-weight:700;letter-spacing:-.6px;color:var(--pv-ink)}
.pv-sub{margin:4px 0 0;color:var(--pv-muted);font-size:13px}
.pv-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.pv-btn{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 14px;border:1px solid var(--pv-line);border-radius:10px;background:#fff;color:var(--pv-ink);font:inherit;font-size:13px;font-weight:550;cursor:pointer;transition:border-color .15s,background .15s}
.pv-btn:hover{border-color:#c8c8c8;background:#fafafa}
.pv-btn.primary{border-color:var(--pv-accent);background:var(--pv-accent);color:#fff}
.pv-btn.primary:hover{background:#111111}

.pv-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px}
.pv-stat{display:flex;align-items:center;gap:14px;padding:16px 18px;border:1px solid var(--pv-line);border-radius:16px;background:#fff;box-shadow:0 6px 18px #2626260a}
.pv-stat-icon{display:grid;flex:0 0 auto;width:48px;height:48px;place-items:center;border-radius:14px}
.pv-stat-icon.t1{background:#f1f1f1;color:#1a1a1a}.pv-stat-icon.t2{background:#f0f0f0;color:#969696}
.pv-stat-icon.t3{background:#f3f3f3;color:#949494}.pv-stat-icon.t4{background:#fef3c7;color:#d97706}
.pv-stat-label{color:var(--pv-muted);font-size:12px}
.pv-stat-value{margin-top:2px;color:var(--pv-ink);font-size:24px;font-weight:700;letter-spacing:-.6px;line-height:1.15}
.pv-stat-note{margin-top:6px;display:inline-block;padding:2px 8px;border-radius:999px;background:#dcfce7;color:#15803d;font-size:11px;font-weight:600}

.pv-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.pv-tabs{display:flex;gap:8px;flex-wrap:wrap}
.pv-tab{height:34px;padding:0 14px;border:1px solid var(--pv-line);border-radius:999px;background:#fff;color:#5f5f5f;font:inherit;font-size:13px;cursor:pointer;transition:all .15s}
.pv-tab:hover{border-color:#c8c8c8}
.pv-tab.active{border-color:var(--pv-accent);background:var(--pv-accent-soft);color:#111111;font-weight:650}
.pv-tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.pv-search{display:flex;align-items:center;gap:8px;height:38px;width:230px;padding:0 12px;border:1px solid var(--pv-line);border-radius:10px;background:#fff;color:var(--pv-muted)}
.pv-search input{width:100%;border:0;outline:0;background:transparent;color:var(--pv-ink);font:inherit;font-size:13px}
.pv-search:focus-within{border-color:#b3b3b3;box-shadow:0 0 0 3px #1a1a1a1a}
.pv-switch{display:flex;align-items:center;gap:8px;color:#5f5f5f;font-size:13px}

.pv-card{border:1px solid var(--pv-line);border-radius:16px;background:#fff;box-shadow:0 6px 18px #2626260a;overflow:hidden}
.pv-table{width:100%;border-collapse:collapse;font-size:13px}
.pv-table th{padding:13px 14px;border-bottom:1px solid var(--pv-line);background:#fbfbfb;color:#535353;font-size:12.5px;font-weight:650;text-align:left;white-space:nowrap}
.pv-table td{padding:11px 14px;border-bottom:1px solid #f4f4f4;color:var(--pv-ink);white-space:nowrap}
.pv-table tr:last-child td{border-bottom:0}
.pv-table tbody tr:hover{background:#fbfbfb}
.pv-table tbody tr.is-out{background:#fff4ee}
.pv-table tbody tr.is-out:hover{background:#ffeee4}
.pv-table tbody tr.is-selected{background:#f4f4f4}
.pv-check{width:16px;height:16px;accent-color:var(--pv-accent);cursor:pointer}
.pv-product{display:flex;align-items:center;gap:12px;min-width:0}
.pv-product-name{max-width:260px;overflow:hidden;text-overflow:ellipsis;font-weight:550}
.pv-product-cat{color:var(--pv-muted);font-size:11.5px}
.pv-badge{display:inline-block;padding:4px 12px;border-radius:8px;font-size:12px;font-weight:600}
.pv-badge.in{background:#dcfce7;color:#15803d}.pv-badge.low{background:#fef3c7;color:#b45309}.pv-badge.out{background:#fee2e2;color:#dc2626}
.pv-rating{display:inline-flex;align-items:center;gap:5px;font-weight:600}
.pv-rating svg{color:#f59e0b;fill:#f59e0b}
.pv-menu-btn{display:grid;width:30px;height:30px;place-items:center;border:0;border-radius:8px;background:transparent;color:#717171;cursor:pointer}
.pv-menu-btn:hover{background:var(--pv-accent-soft);color:#111111}
.pv-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px 16px;border-top:1px solid var(--pv-line);color:var(--pv-muted);font-size:13px}
.pv-bulk{display:flex;align-items:center;gap:12px;padding:10px 14px;border-bottom:1px solid var(--pv-line);background:#f4f4f4;color:#111111;font-size:13px;font-weight:600}

.pv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px;padding:16px}
.pv-tile{position:relative;display:grid;gap:10px;padding:12px;border:1px solid var(--pv-line);border-radius:14px;background:#fff}
.pv-tile.is-out{background:#fff4ee}
.pv-tile-img{display:grid;place-items:center;height:150px;overflow:hidden;border-radius:10px;background:#efefef;color:#919191}
.pv-tile-img img{width:100%;height:100%;object-fit:cover}
.pv-tile-name{font-weight:600;font-size:13.5px;color:var(--pv-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pv-tile-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.pv-tile .pv-menu-btn{position:absolute;top:18px;right:18px;background:#ffffffd9}
.pv-empty{padding:48px 16px;text-align:center;color:var(--pv-muted);font-size:14px}

.admin-dashboard[data-theme="dark"] .pv{--pv-line:#3b3b3b;--pv-ink:#f1f1f1;--pv-muted:#acacac;--pv-accent-soft:#353535}
.admin-dashboard[data-theme="dark"] .pv-btn,.admin-dashboard[data-theme="dark"] .pv-tab,.admin-dashboard[data-theme="dark"] .pv-search,.admin-dashboard[data-theme="dark"] .pv-stat,.admin-dashboard[data-theme="dark"] .pv-card,.admin-dashboard[data-theme="dark"] .pv-tile{background:#252525;color:var(--pv-ink)}
.admin-dashboard[data-theme="dark"] .pv-btn:hover{background:#303030}
.admin-dashboard[data-theme="dark"] .pv-btn.primary{background:#1a1a1a;color:#fff}
.admin-dashboard[data-theme="dark"] .pv-tab{color:#bcbcbc}
.admin-dashboard[data-theme="dark"] .pv-tab.active{background:#353535;color:#bdbdbd;border-color:#1a1a1a}
.admin-dashboard[data-theme="dark"] .pv-table th{background:#222222;color:#bcbcbc}
.admin-dashboard[data-theme="dark"] .pv-table td{border-color:#313131}
.admin-dashboard[data-theme="dark"] .pv-table tbody tr:hover{background:#2e2e2e}
.admin-dashboard[data-theme="dark"] .pv-table tbody tr.is-out{background:#33211f}
.admin-dashboard[data-theme="dark"] .pv-table tbody tr.is-selected{background:#353535}
.admin-dashboard[data-theme="dark"] .pv-tile.is-out{background:#33211f}
.admin-dashboard[data-theme="dark"] .pv-bulk{background:#353535;color:#bdbdbd}
.admin-dashboard[data-theme="dark"] .pv-tile-img{background:#313131}
.admin-dashboard[data-theme="dark"] .pv-switch{color:#bcbcbc}

@media (max-width:1100px){.pv-stats{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:560px){.pv-stats{grid-template-columns:1fr}.pv-search{width:100%}.pv-tools{width:100%}.pv-actions{width:100%}}
`;
