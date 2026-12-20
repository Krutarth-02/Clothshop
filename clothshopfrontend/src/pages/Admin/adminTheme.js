// KK Brothers admin look: navy sidebar, indigo accents, soft light canvas.
// Pure styling layer applied after the base admin styles; no data or behaviour here.
export default `
.admin-dashboard{--admin-purple:#4f46e5;--kk-navy:#0f1836;--kk-navy-2:#162247;--kk-indigo:#4f46e5;--kk-indigo-soft:#eef0ff;--kk-line:#e8ecf6}
.admin-dashboard[data-theme="light"]{background:#eef1fa}

/* Sidebar */
.admin-dashboard .admin-sidebar{width:216px;padding:22px 14px 14px;border:0;border-radius:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;color:#aab4d4;background:linear-gradient(180deg,#14204a 0%,#0d1531 100%);box-shadow:0 14px 34px #0c143a40}
.admin-dashboard[data-theme="dark"] .admin-sidebar{background:linear-gradient(180deg,#14204a 0%,#0d1531 100%);border:0}
.admin-dashboard .admin-brand{padding:2px 8px 26px;color:#fff;font-size:16px;letter-spacing:-.3px}
.admin-dashboard[data-theme="dark"] .admin-brand{color:#fff}
.admin-dashboard .admin-brand-mark{width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#6366f1,#4338ca);box-shadow:0 6px 16px #4f46e555}
.admin-brand-copy{display:grid;min-width:0;line-height:1.2}
.admin-brand-copy strong{overflow:hidden;font-size:15px;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
.admin-brand-copy small{color:#8e9bc6;font-size:11px;font-weight:500;letter-spacing:0}
.admin-dashboard .admin-nav-label{margin:0 10px 10px;color:#6f7cab;font-size:10px}
.admin-dashboard .admin-nav{gap:3px}
.admin-dashboard .admin-nav-link,.admin-dashboard[data-theme="dark"] .admin-nav-link{min-height:42px;gap:12px;padding:0 13px;border-radius:11px;color:#b3bdde;font-size:13px;font-weight:500}
.admin-dashboard .admin-nav-link:hover,.admin-dashboard[data-theme="dark"] .admin-nav-link:hover{color:#fff;background:#ffffff12}
.admin-dashboard .admin-nav-link.active,.admin-dashboard[data-theme="dark"] .admin-nav-link.active{color:#fff;background:linear-gradient(135deg,#5b5bf0,#4338ca);font-weight:600;box-shadow:0 8px 18px #4338ca55}
.admin-dashboard .admin-nav-link.active svg{color:#fff}
.admin-dashboard .admin-sidebar::-webkit-scrollbar{display:none}
.admin-dashboard .admin-nav-label.account-label{margin-top:26px}
.admin-dashboard .admin-sidebar-foot{flex:0 0 auto;color:#6f7cab;font-size:10px}
.admin-dashboard .admin-nav-link{flex:0 0 auto}
.admin-dashboard .admin-logout:hover{color:#ffb4b4;background:#ff5a5a1c}

/* Layout */
.admin-dashboard .admin-main{width:calc(100% - 216px);margin-left:216px;border:0;border-radius:18px;background:transparent;overflow:visible}
.admin-dashboard[data-theme="dark"] .admin-main{background:#1a1921}
.admin-dashboard .admin-content{padding:26px 30px 36px}

/* Navbar (storefront-style): flat white bar, brand left, links centre, actions right */
.admin-dashboard .admin-topbar{top:0;height:74px;margin:0;padding:0 30px;gap:24px;border:0;border-bottom:1px solid var(--kk-line);border-radius:0;background:#fff;box-shadow:none;backdrop-filter:none}
.admin-dashboard[data-theme="dark"] .admin-topbar{background:#1a1921;border-bottom-color:#34323d}
/* Wide search, centred in the navbar */
.admin-dashboard .admin-topbar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,580px) minmax(max-content,1fr);align-items:center}
.admin-dashboard .admin-topbar .admin-mobile-menu{display:none}
.admin-dashboard .admin-search-container{grid-column:2;width:100%;margin:0}
.admin-dashboard .admin-top-actions{grid-column:3;justify-self:end;flex-wrap:nowrap}
.admin-dashboard .admin-account-trigger{flex:0 0 auto;white-space:nowrap}
.admin-dashboard .admin-search{width:100%;height:46px;padding:0 16px;gap:10px;border:1px solid var(--kk-line);border-radius:999px;background:#f6f7fd;box-shadow:none;cursor:text}
.admin-dashboard .admin-search input{width:100%;opacity:1;font-size:14px}
.admin-dashboard .admin-search svg{flex:0 0 auto;color:#6b7497}
.admin-dashboard .admin-search:focus-within{border-color:#8b93f5;background:#fff;box-shadow:0 0 0 3px #4f46e51a}
.admin-dashboard[data-theme="dark"] .admin-search{background:#23212b;border-color:#34323d}
.admin-dashboard[data-theme="dark"] .admin-search svg{color:#aaa8b4}
.admin-search-hint{display:inline-block;margin-left:auto;flex:0 0 auto;padding:2px 8px;border-radius:6px;color:#8d96b8;background:#e9ecf8;font-size:10px;font-weight:600;white-space:nowrap}
.admin-dashboard .admin-top-actions{gap:6px}
.admin-dashboard .admin-top-actions .mantine-ActionIcon-root,.admin-dashboard .admin-top-actions .mantine-Button-root[data-variant="subtle"]{border:0;background:transparent;box-shadow:none;color:#111a3d}
.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-ActionIcon-root,.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-Button-root[data-variant="subtle"]{color:#f3f1f8}
.admin-dashboard .admin-top-actions .mantine-ActionIcon-root:hover,.admin-dashboard .admin-top-actions .mantine-Button-root[data-variant="subtle"]:hover{background:#f3f4fd}
.admin-dashboard .admin-account-trigger{min-height:46px;padding:3px 12px 3px 4px;border:1px solid var(--kk-line);border-radius:999px;background:#fff}
.admin-dashboard[data-theme="dark"] .admin-account-trigger{background:#23212b;border-color:#34323d}
.admin-dashboard[data-theme="dark"] .admin-account-name{color:#f3f1f8}
.admin-dashboard .admin-search{height:42px;width:100%;border:1px solid var(--kk-line);border-radius:12px;background:#fff;box-shadow:0 2px 8px #1a2a6c0a}
.admin-dashboard .admin-search input{font-size:13px}
.admin-dashboard .admin-search:focus-within{border-color:#a5acfa;box-shadow:0 0 0 3px #4f46e51a}
.admin-search-hint{margin-left:auto;flex:0 0 auto;white-space:nowrap;padding:2px 7px;border-radius:6px;color:#8d96b8;background:#f1f3fb;font-size:10px;font-weight:600}
.admin-dashboard .admin-account-trigger{min-height:44px;padding:3px 10px 3px 6px;border-radius:14px;background:#fff;border:1px solid var(--kk-line)}
.admin-dashboard .admin-account-name{max-width:150px;font-size:13px;font-weight:600;color:#1c2447}

/* Heading */
.admin-dashboard .admin-eyebrow{display:none}
.admin-dashboard .admin-heading-row{margin:6px 0 20px}
.admin-dashboard .admin-heading{margin-bottom:2px;font-size:clamp(26px,2.4vw,32px);font-weight:750;letter-spacing:-1px;color:#111a3d}
.admin-dashboard[data-theme="dark"] .admin-heading{color:#f3f1f8}

/* Stat cards */
.admin-dashboard .admin-stat-grid{gap:16px;margin-bottom:18px}
.admin-dashboard .admin-stat-card{display:flex;align-items:center;gap:16px;min-height:112px;padding:18px 20px;border:1px solid var(--kk-line);border-radius:16px;background:#fff;box-shadow:0 6px 18px #1a2a6c0d}
.admin-dashboard[data-theme="dark"] .admin-stat-card{background:#23212b;border-color:#34313f}
.admin-stat-icon{display:grid;width:52px;height:52px;flex:0 0 auto;place-items:center;border-radius:15px}
.tone-peach .admin-stat-icon{color:#4f46e5;background:#eef0ff}
.tone-sage .admin-stat-icon{color:#16a37a;background:#e6f8f1}
.tone-blue .admin-stat-icon{color:#8b5cf6;background:#f1ebff}
.tone-rose .admin-stat-icon{color:#f59e0b;background:#fff3df}
.admin-stat-copy{min-width:0}
.admin-stat-label{color:#6b7497;font-size:13px;font-weight:500}
.admin-stat-figure{margin-top:2px;overflow:hidden;color:#111a3d;font-size:clamp(22px,2vw,28px);font-weight:750;letter-spacing:-.8px;line-height:1.15;text-overflow:ellipsis;white-space:nowrap}
.admin-dashboard[data-theme="dark"] .admin-stat-figure{color:#f3f1f8}
.admin-stat-sub{margin-top:5px;overflow:hidden;color:#16a37a;font-size:11px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}

/* Panels, tables, controls */
.admin-dashboard .admin-panel,.admin-dashboard .admin-overview-card{border:1px solid var(--kk-line);border-radius:16px;box-shadow:0 6px 18px #1a2a6c0d}
.admin-dashboard[data-theme="light"] .admin-panel,.admin-dashboard[data-theme="light"] .admin-overview-card{background:#fff}
.admin-dashboard .mantine-Table-thead th{color:#6b7497;font-size:12px;font-weight:600}
.admin-dashboard[data-theme="light"] .mantine-Table-thead th{background:#f7f8fd}
.admin-dashboard .mantine-Table-table{--table-border-color:#eef0f8}
.admin-dashboard[data-theme="light"] .mantine-Table-table{background:#fff}
.admin-dashboard[data-theme="light"] .mantine-Table-scrollContainer{border-radius:14px}
.admin-dashboard .mantine-Table-tbody tr:hover{background:#f7f8ff}
.admin-dashboard .mantine-Paper-root.mantine-Paper-root[data-with-border]{border-color:var(--kk-line)}
.admin-dashboard .mantine-Input-input,.admin-dashboard .mantine-Select-input,.admin-dashboard .mantine-Textarea-input{border-color:var(--kk-line);border-radius:10px}
.admin-dashboard .mantine-Input-input:focus,.admin-dashboard .mantine-Select-input:focus,.admin-dashboard .mantine-Textarea-input:focus{border-color:#8b93f5}
.admin-dashboard .mantine-Pagination-control[data-active]{border-color:#4f46e5;background:#4f46e5}
.admin-dashboard .mantine-Badge-root[data-variant="light"][data-color="violet"]{color:#4338ca;background:#eef0ff}
.admin-dashboard .admin-more{border-color:var(--kk-line)}

@media (max-width:1100px){.admin-search-hint{display:none}.admin-dashboard .admin-sidebar{width:200px}.admin-dashboard .admin-main{width:calc(100% - 200px);margin-left:200px}}
@media (max-width:820px){.admin-dashboard .admin-topbar{display:flex}.admin-dashboard .admin-topbar .admin-mobile-menu{display:inline-flex}.admin-dashboard .admin-search-container{flex:1 1 auto;min-width:0}.admin-search-hint{display:none}.admin-topbar{padding:0 14px!important;gap:6px!important}.admin-dashboard .admin-content{padding:20px 16px 30px}.admin-dashboard .admin-sidebar{width:236px;border-radius:0 18px 18px 0}.admin-dashboard .admin-main{width:100%;margin-left:0}}
@media (max-width:560px){.admin-dashboard .admin-stat-card{min-height:92px;padding:14px}.admin-stat-icon{width:44px;height:44px}}
/* Buttons: Mantine sets colours inline, so override its variables with !important */
.admin-dashboard .mantine-Button-root:not([data-variant]),.admin-dashboard .mantine-Button-root[data-variant="filled"]{--button-bg:#4f46e5!important;--button-hover:#4338ca!important;--button-color:#fff!important;border-radius:10px;box-shadow:0 6px 14px #4338ca33}
.admin-dashboard .mantine-Button-root[data-variant="light"]{--button-bg:#eef0ff!important;--button-hover:#e0e4ff!important;--button-color:#4338ca!important;border-radius:10px}
.admin-dashboard .mantine-Button-root[data-variant="default"]{border-radius:10px;border-color:var(--kk-line)}
.admin-dashboard[data-theme="dark"] .mantine-Button-root[data-variant="light"]{--button-bg:#2d2a4a!important;--button-hover:#37335c!important;--button-color:#c9c4ff!important}

.kk-delivery-tab{padding:7px 14px;border-radius:999px;font-size:13px;font-weight:600;color:#5b6486;text-decoration:none;border:1px solid transparent}
.kk-delivery-tab:hover{background:#eef0ff;color:#4f46e5}
.kk-delivery-tab.active{background:#4f46e5;color:#fff}

/* Refresh button */
.admin-dashboard .kk-refresh-btn{height:42px;padding:0 16px;border-color:var(--kk-line);color:#1c2447;font-weight:600;background:#fff}
.admin-dashboard .kk-refresh-btn:hover{color:#4f46e5;border-color:#c7cbf8;background:#f7f8ff}
.admin-dashboard[data-theme="dark"] .kk-refresh-btn{color:#f3f1f8;background:#23212b;border-color:#34313f}
.kk-spin{animation:kk-spin .8s linear infinite}
@keyframes kk-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.kk-spin{animation-duration:2.4s}}

/* ---- Module pages (products, orders, categories, inventory, customers, reviews, payments, notifications) ---- */
.admin-dashboard .admin-content>.mantine-Stack-root{gap:20px}
.admin-dashboard .admin-content .mantine-Paper-root[data-with-border]{border-color:var(--kk-line)}
.admin-dashboard[data-theme="light"] .admin-content .mantine-Paper-root[data-with-border]{background:#fff;box-shadow:0 6px 18px #1a2a6c0d}
.admin-dashboard .admin-content .mantine-Table-th{padding:14px 16px;border-bottom:1px solid var(--kk-line);color:#6b7497;font-size:12px;font-weight:600;white-space:nowrap}
.admin-dashboard .admin-content .mantine-Table-td{padding:14px 16px;font-size:13.5px;border-color:#eef0f8}
.admin-dashboard .admin-content .mantine-Table-tr:last-child .mantine-Table-td{border-bottom:0}
.admin-dashboard .admin-content .mantine-Paper-root>.mantine-Table-scrollContainer{margin:-4px}
.admin-dashboard .admin-content .mantine-Badge-root{height:24px;padding:0 12px;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:0;text-transform:none}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="teal"]{color:#0b7a4b;background:#dcf7ea}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="red"]{color:#b42318;background:#fde8e8}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="yellow"]{color:#a15c07;background:#fff1d6}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="gray"]{color:#505a7d;background:#eceff8}
.admin-dashboard .admin-content .mantine-Select-input,.admin-dashboard .admin-content .mantine-TextInput-input{background:#fff;height:40px}
.admin-dashboard .mantine-ActionIcon-root[data-variant="subtle"][data-color="dark"]{color:#4a5378}
.admin-dashboard .mantine-ActionIcon-root[data-variant="subtle"][data-color="dark"]:hover{color:#4f46e5;background:#eef0ff}
.admin-dashboard .mantine-ActionIcon-root[data-variant="subtle"][data-color="red"]:hover{background:#fde8e8}
.kk-thumb{display:grid;width:42px;height:42px;flex:0 0 auto;place-items:center;overflow:hidden;border-radius:10px;color:#8a93b5;background:#eef0f8}
.kk-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.kk-category-card{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;transition:transform .15s,box-shadow .15s}
.kk-category-card:hover{transform:translateY(-2px);box-shadow:0 12px 26px #1a2a6c1c!important}
.kk-category-icon{display:grid;width:76px;height:76px;margin-bottom:4px;place-items:center;border-radius:22px;color:#4f46e5;background:linear-gradient(145deg,#eef0ff,#e3e6ff)}
.kk-notice-list{overflow:hidden}
.kk-notice{display:flex;align-items:center;gap:14px;padding:16px 20px;border-bottom:1px solid #eef0f8}
.kk-notice:last-child{border-bottom:0}
.kk-notice.unread{background:#f7f8ff}
.kk-notice-icon{display:grid;width:40px;height:40px;flex:0 0 auto;place-items:center;border-radius:12px;color:#4f46e5;background:#eef0ff}
.kk-notice-body{display:grid;min-width:0;flex:1;gap:2px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.kk-notice-body strong{font-size:14px}
.kk-notice-body span{color:#6b7497;font-size:13px}
.kk-notice-body small{color:#9aa2c0;font-size:11px}
.admin-dashboard[data-theme="dark"] .kk-notice{border-color:#34313f}
.admin-dashboard[data-theme="dark"] .kk-notice.unread{background:#26233a}
.admin-dashboard[data-theme="dark"] .kk-notice-body span{color:#aaa8b4}
.admin-dashboard[data-theme="dark"] .kk-thumb{background:#2d2b38}
`;
