// KK Brothers admin look: navy sidebar, indigo accents, soft light canvas.
// Pure styling layer applied after the base admin styles; no data or behaviour here.
export default `
.admin-dashboard{--admin-purple:#0369a1;--kk-navy:#0c2a3f;--kk-navy-2:#0369a1;--kk-indigo:#0369a1;--kk-indigo-soft:#e0f2fe;--kk-line:#d9ebf7}
.admin-dashboard[data-theme="light"]{background:#f0f9ff}

/* Sidebar */
.admin-dashboard .admin-sidebar{width:216px;padding:22px 14px 14px;border:0;border-radius:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;color:#cfe8f8;background:linear-gradient(180deg,#0369a1 0%,#075985 100%);box-shadow:0 14px 34px #03121f40}
.admin-dashboard[data-theme="dark"] .admin-sidebar{background:linear-gradient(180deg,#0369a1 0%,#075985 100%);border:0}
.admin-dashboard .admin-brand{padding:2px 8px 26px;color:#fff;font-size:16px;letter-spacing:-.3px}
.admin-dashboard[data-theme="dark"] .admin-brand{color:#fff}
.admin-dashboard .admin-brand-mark{width:38px;height:38px;border-radius:11px;background:linear-gradient(145deg,#0ea5e9,#0369a1);box-shadow:0 6px 16px #0369a155}
.admin-brand-copy{display:grid;min-width:0;line-height:1.2}
.admin-brand-copy strong{overflow:hidden;font-size:15px;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
.admin-brand-copy small{color:#a9d4ee;font-size:11px;font-weight:500;letter-spacing:0}
.admin-dashboard .admin-nav-label{margin:0 10px 10px;color:#8fc4e3;font-size:10px}
.admin-dashboard .admin-nav{gap:3px}
.admin-dashboard .admin-nav-link,.admin-dashboard[data-theme="dark"] .admin-nav-link{min-height:42px;gap:12px;padding:0 13px;border-radius:11px;color:#e0f2fe;font-size:13px;font-weight:500}
.admin-dashboard .admin-nav-link:hover,.admin-dashboard[data-theme="dark"] .admin-nav-link:hover{color:#fff;background:#ffffff12}
.admin-dashboard .admin-nav-link.active,.admin-dashboard[data-theme="dark"] .admin-nav-link.active{color:#fff;background:linear-gradient(135deg,#0369a1,#0369a1);font-weight:600;box-shadow:0 8px 18px #0369a155}
.admin-dashboard .admin-nav-link.active svg{color:#fff}
.admin-dashboard .admin-sidebar::-webkit-scrollbar{display:none}
.admin-dashboard .admin-nav-label.account-label{margin-top:26px}
.admin-dashboard .admin-sidebar-foot{flex:0 0 auto;color:#8fc4e3;font-size:10px}
.admin-dashboard .admin-nav-link{flex:0 0 auto}
.admin-dashboard .admin-logout:hover{color:#ffb4b4;background:#ff5a5a1c}

/* Layout */
.admin-dashboard .admin-main{width:calc(100% - 216px);margin-left:216px;border:0;border-radius:18px;background:transparent;overflow:visible}
.admin-dashboard[data-theme="dark"] .admin-main{background:#0b1d2b}
.admin-dashboard .admin-content{padding:26px 30px 36px}

/* Navbar (storefront-style): flat white bar, brand left, links centre, actions right */
.admin-dashboard .admin-topbar{top:0;height:74px;margin:0;padding:0 30px;gap:24px;border:0;border-bottom:1px solid var(--kk-line);border-radius:0;background:#fff;box-shadow:none;backdrop-filter:none}
.admin-dashboard[data-theme="dark"] .admin-topbar{background:#0b1d2b;border-bottom-color:#1f3f57}
/* Wide search, centred in the navbar */
.admin-dashboard .admin-topbar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,580px) minmax(max-content,1fr);align-items:center}
.admin-dashboard .admin-topbar .admin-mobile-menu{display:none}
.admin-dashboard .admin-search-container{grid-column:2;width:100%;margin:0}
.admin-dashboard .admin-top-actions{grid-column:3;justify-self:end;flex-wrap:nowrap}
.admin-dashboard .admin-account-trigger{flex:0 0 auto;white-space:nowrap}
.admin-dashboard .admin-search{width:100%;height:46px;padding:0 16px;gap:10px;border:1px solid var(--kk-line);border-radius:999px;background:#f5fbff;box-shadow:none;cursor:text}
.admin-dashboard .admin-search input{width:100%;opacity:1;font-size:14px}
.admin-dashboard .admin-search svg{flex:0 0 auto;color:#5b7a90}
.admin-dashboard .admin-search:focus-within{border-color:#7dd3fc;background:#fff;box-shadow:0 0 0 3px #0369a11a}
.admin-dashboard[data-theme="dark"] .admin-search{background:#10283a;border-color:#1f3f57}
.admin-dashboard[data-theme="dark"] .admin-search svg{color:#9bb9cf}
.admin-search-hint{display:inline-block;margin-left:auto;flex:0 0 auto;padding:2px 8px;border-radius:6px;color:#7a95a8;background:#e3f1fb;font-size:10px;font-weight:600;white-space:nowrap}
.admin-dashboard .admin-top-actions{gap:6px}
.admin-dashboard .admin-top-actions .mantine-ActionIcon-root,.admin-dashboard .admin-top-actions .mantine-Button-root[data-variant="subtle"]{border:0;background:transparent;box-shadow:none;color:#0c2a3f}
.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-ActionIcon-root,.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-Button-root[data-variant="subtle"]{color:#e8f4fc}
.admin-dashboard .admin-top-actions .mantine-ActionIcon-root:hover,.admin-dashboard .admin-top-actions .mantine-Button-root[data-variant="subtle"]:hover{background:#e6f4fd}
.admin-dashboard .admin-account-trigger{min-height:46px;padding:3px 12px 3px 4px;border:1px solid var(--kk-line);border-radius:999px;background:#fff}
.admin-dashboard[data-theme="dark"] .admin-account-trigger{background:#10283a;border-color:#1f3f57}
.admin-dashboard[data-theme="dark"] .admin-account-name{color:#e8f4fc}
.admin-dashboard .admin-search{height:42px;width:100%;border:1px solid var(--kk-line);border-radius:12px;background:#fff;box-shadow:0 2px 8px #0b2a400a}
.admin-dashboard .admin-search input{font-size:13px}
.admin-dashboard .admin-search:focus-within{border-color:#7dd3fc;box-shadow:0 0 0 3px #0369a11a}
.admin-search-hint{margin-left:auto;flex:0 0 auto;white-space:nowrap;padding:2px 7px;border-radius:6px;color:#7a95a8;background:#e3f1fb;font-size:10px;font-weight:600}
.admin-dashboard .admin-account-trigger{min-height:44px;padding:3px 10px 3px 6px;border-radius:14px;background:#fff;border:1px solid var(--kk-line)}
.admin-dashboard .admin-account-name{max-width:150px;font-size:13px;font-weight:600;color:#0369a1}

/* Heading */
.admin-dashboard .admin-eyebrow{display:none}
.admin-dashboard .admin-heading-row{margin:6px 0 20px}
.admin-dashboard .admin-heading{margin-bottom:2px;font-size:clamp(26px,2.4vw,32px);font-weight:750;letter-spacing:-1px;color:#0c2a3f}
.admin-dashboard[data-theme="dark"] .admin-heading{color:#e8f4fc}

/* Stat cards */
.admin-dashboard .admin-stat-grid{gap:16px;margin-bottom:18px}
.admin-dashboard .admin-stat-card{display:flex;align-items:center;gap:16px;min-height:112px;padding:18px 20px;border:1px solid var(--kk-line);border-radius:16px;background:#fff;box-shadow:0 6px 18px #0b2a400d}
.admin-dashboard[data-theme="dark"] .admin-stat-card{background:#10283a;border-color:#1f3f57}
.admin-stat-icon{display:grid;width:52px;height:52px;flex:0 0 auto;place-items:center;border-radius:15px}
.tone-peach .admin-stat-icon{color:#0369a1;background:#e0f2fe}
.tone-sage .admin-stat-icon{color:#16a37a;background:#e6f8f1}
.tone-blue .admin-stat-icon{color:#0ea5e9;background:#e0f2fe}
.tone-rose .admin-stat-icon{color:#f59e0b;background:#fff3df}
.admin-stat-copy{min-width:0}
.admin-stat-label{color:#5b7a90;font-size:13px;font-weight:500}
.admin-stat-figure{margin-top:2px;overflow:hidden;color:#0c2a3f;font-size:clamp(22px,2vw,28px);font-weight:750;letter-spacing:-.8px;line-height:1.15;text-overflow:ellipsis;white-space:nowrap}
.admin-dashboard[data-theme="dark"] .admin-stat-figure{color:#e8f4fc}
.admin-stat-sub{margin-top:5px;overflow:hidden;color:#16a37a;font-size:11px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}

/* Panels, tables, controls */
.admin-dashboard .admin-panel,.admin-dashboard .admin-overview-card{border:1px solid var(--kk-line);border-radius:16px;box-shadow:0 6px 18px #0b2a400d}
.admin-dashboard[data-theme="light"] .admin-panel,.admin-dashboard[data-theme="light"] .admin-overview-card{background:#fff}
.admin-dashboard .mantine-Table-thead th{color:#5b7a90;font-size:12px;font-weight:600}
.admin-dashboard[data-theme="light"] .mantine-Table-thead th{background:#f5fbff}
.admin-dashboard .mantine-Table-table{--table-border-color:#e3f1fb}
.admin-dashboard[data-theme="light"] .mantine-Table-table{background:#fff}
.admin-dashboard[data-theme="light"] .mantine-Table-scrollContainer{border-radius:14px}
.admin-dashboard .mantine-Table-tbody tr:hover{background:#f5fbff}
.admin-dashboard .mantine-Paper-root.mantine-Paper-root[data-with-border]{border-color:var(--kk-line)}
.admin-dashboard .mantine-Input-input,.admin-dashboard .mantine-Select-input,.admin-dashboard .mantine-Textarea-input{border-color:var(--kk-line);border-radius:10px}
.admin-dashboard .mantine-Input-input:focus,.admin-dashboard .mantine-Select-input:focus,.admin-dashboard .mantine-Textarea-input:focus{border-color:#7dd3fc}
.admin-dashboard .mantine-Pagination-control[data-active]{border-color:#0369a1;background:#0369a1}
.admin-dashboard .mantine-Badge-root[data-variant="light"][data-color="violet"]{color:#0369a1;background:#e0f2fe}
.admin-dashboard .admin-more{border-color:var(--kk-line)}

@media (max-width:1100px){.admin-search-hint{display:none}.admin-dashboard .admin-sidebar{width:200px}.admin-dashboard .admin-main{width:calc(100% - 200px);margin-left:200px}}
@media (max-width:820px){.admin-dashboard .admin-topbar{display:flex}.admin-dashboard .admin-topbar .admin-mobile-menu{display:inline-flex}.admin-dashboard .admin-search-container{flex:1 1 auto;min-width:0}.admin-search-hint{display:none}.admin-topbar{padding:0 14px!important;gap:6px!important}.admin-dashboard .admin-content{padding:20px 16px 30px}.admin-dashboard .admin-sidebar{width:236px;border-radius:0 18px 18px 0}.admin-dashboard .admin-main{width:100%;margin-left:0}}
@media (max-width:560px){.admin-dashboard .admin-stat-card{min-height:92px;padding:14px}.admin-stat-icon{width:44px;height:44px}}
/* Buttons: Mantine sets colours inline, so override its variables with !important */
.admin-dashboard .mantine-Button-root:not([data-variant]),.admin-dashboard .mantine-Button-root[data-variant="filled"]{--button-bg:#0369a1!important;--button-hover:#0369a1!important;--button-color:#fff!important;border-radius:10px;box-shadow:0 6px 14px #0369a133}
.admin-dashboard .mantine-Button-root[data-variant="light"]{--button-bg:#e0f2fe!important;--button-hover:#c9e8fb!important;--button-color:#0369a1!important;border-radius:10px}
.admin-dashboard .mantine-Button-root[data-variant="default"]{border-radius:10px;border-color:var(--kk-line)}
.admin-dashboard[data-theme="dark"] .mantine-Button-root[data-variant="light"]{--button-bg:#123248!important;--button-hover:#1a4766!important;--button-color:#bae6fd!important}

.kk-delivery-tab{padding:7px 14px;border-radius:999px;font-size:13px;font-weight:600;color:#4f6d82;text-decoration:none;border:1px solid transparent}
.kk-delivery-tab:hover{background:#e0f2fe;color:#0369a1}
.kk-delivery-tab.active{background:#0369a1;color:#fff}

/* Refresh button */
.admin-dashboard .kk-refresh-btn{height:42px;padding:0 16px;border-color:var(--kk-line);color:#0369a1;font-weight:600;background:#fff}
.admin-dashboard .kk-refresh-btn:hover{color:#0369a1;border-color:#bae6fd;background:#f5fbff}
.admin-dashboard[data-theme="dark"] .kk-refresh-btn{color:#e8f4fc;background:#10283a;border-color:#1f3f57}
.kk-spin{animation:kk-spin .8s linear infinite}
@keyframes kk-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.kk-spin{animation-duration:2.4s}}

/* ---- Module pages (products, orders, categories, inventory, customers, reviews, payments, notifications) ---- */
.admin-dashboard .admin-content>.mantine-Stack-root{gap:20px}
.admin-dashboard .admin-content .mantine-Paper-root[data-with-border]{border-color:var(--kk-line)}
.admin-dashboard[data-theme="light"] .admin-content .mantine-Paper-root[data-with-border]{background:#fff;box-shadow:0 6px 18px #0b2a400d}
.admin-dashboard .admin-content .mantine-Table-th{padding:14px 16px;border-bottom:1px solid var(--kk-line);color:#5b7a90;font-size:12px;font-weight:600;white-space:nowrap}
.admin-dashboard .admin-content .mantine-Table-td{padding:14px 16px;font-size:13.5px;border-color:#e3f1fb}
.admin-dashboard .admin-content .mantine-Table-tr:last-child .mantine-Table-td{border-bottom:0}
.admin-dashboard .admin-content .mantine-Paper-root>.mantine-Table-scrollContainer{margin:-4px}
.admin-dashboard .admin-content .mantine-Badge-root{height:24px;padding:0 12px;border-radius:999px;font-size:11px;font-weight:600;letter-spacing:0;text-transform:none}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="teal"]{color:#0b7a4b;background:#dcf7ea}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="red"]{color:#b42318;background:#fde8e8}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="yellow"]{color:#a15c07;background:#fff1d6}
.admin-dashboard .admin-content .mantine-Badge-root[data-variant="light"][data-color="gray"]{color:#3f5d72;background:#e3f1fb}
.admin-dashboard .admin-content .mantine-Select-input,.admin-dashboard .admin-content .mantine-TextInput-input{background:#fff;height:40px}
.admin-dashboard .mantine-ActionIcon-root[data-variant="subtle"][data-color="dark"]{color:#3f5d72}
.admin-dashboard .mantine-ActionIcon-root[data-variant="subtle"][data-color="dark"]:hover{color:#0369a1;background:#e0f2fe}
.admin-dashboard .mantine-ActionIcon-root[data-variant="subtle"][data-color="red"]:hover{background:#fde8e8}
.kk-thumb{display:grid;width:42px;height:42px;flex:0 0 auto;place-items:center;overflow:hidden;border-radius:10px;color:#7a95a8;background:#e3f1fb}
.kk-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.kk-category-card{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;transition:transform .15s,box-shadow .15s}
.kk-category-card:hover{transform:translateY(-2px);box-shadow:0 12px 26px #0b2a401c!important}
.kk-category-icon{display:grid;width:76px;height:76px;margin-bottom:4px;place-items:center;border-radius:22px;color:#0369a1;background:linear-gradient(145deg,#e0f2fe,#e3e6ff)}
.kk-notice-list{overflow:hidden}
.kk-notice{display:flex;align-items:center;gap:14px;padding:16px 20px;border-bottom:1px solid #e3f1fb}
.kk-notice:last-child{border-bottom:0}
.kk-notice.unread{background:#f5fbff}
.kk-notice-icon{display:grid;width:40px;height:40px;flex:0 0 auto;place-items:center;border-radius:12px;color:#0369a1;background:#e0f2fe}
.kk-notice-body{display:grid;min-width:0;flex:1;gap:2px;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.kk-notice-body strong{font-size:14px}
.kk-notice-body span{color:#5b7a90;font-size:13px}
.kk-notice-body small{color:#9aa2c0;font-size:11px}
.admin-dashboard[data-theme="dark"] .kk-notice{border-color:#1f3f57}
.admin-dashboard[data-theme="dark"] .kk-notice.unread{background:#26233a}
.admin-dashboard[data-theme="dark"] .kk-notice-body span{color:#9bb9cf}
.admin-dashboard[data-theme="dark"] .kk-thumb{background:#2d2b38}
`;
