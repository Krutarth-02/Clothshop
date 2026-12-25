// Shared look for the admin, super admin and delivery portals. It follows the storefront: deep forest green,
// cream accents, dark buttons. Applied last, after each portal's own styles.
export default `
.admin-dashboard,.superadmin-shell{
  --admin-ink:#0c2a3f;--admin-muted:#5b7a90;--admin-line:#d9ebf7;--admin-purple:#0369a1;--admin-green:#19aa78;--kk-line:#d9ebf7;
  --mantine-primary-color-filled:#0369a1;--mantine-primary-color-filled-hover:#0369a1;--mantine-primary-color-light:#e0f2fe;--mantine-primary-color-light-hover:#c9e8fb;--mantine-primary-color-light-color:#0369a1;--mantine-primary-color-outline:#0369a1;--mantine-primary-color-outline-hover:#e0f2fe;
  --mantine-color-violet-filled:#0369a1;--mantine-color-violet-filled-hover:#0369a1;--mantine-color-violet-light:#e0f2fe;--mantine-color-violet-light-hover:#c9e8fb;--mantine-color-violet-light-color:#0369a1;--mantine-color-violet-outline:#0369a1;--mantine-color-violet-text:#0369a1;
  --mantine-color-indigo-filled:#0369a1;--mantine-color-indigo-filled-hover:#0369a1;--mantine-color-indigo-light:#e0f2fe;--mantine-color-indigo-light-hover:#c9e8fb;--mantine-color-indigo-light-color:#0369a1;--mantine-color-indigo-outline:#0369a1;--mantine-color-indigo-text:#0369a1;
  --mantine-color-blue-filled:#0369a1;--mantine-color-blue-filled-hover:#0369a1;--mantine-color-blue-light:#e0f2fe;--mantine-color-blue-light-hover:#c9e8fb;--mantine-color-blue-light-color:#0369a1;--mantine-color-blue-outline:#0369a1;--mantine-color-blue-text:#0369a1;
}
.admin-dashboard[data-theme="dark"],.superadmin-shell[data-theme="dark"]{
  --admin-ink:#e8f4fc;--admin-muted:#9bb9cf;--admin-line:#1f3f57;--kk-line:#1f3f57;
  --mantine-primary-color-filled:#e0f2fe;--mantine-primary-color-filled-hover:#bae6fd;--mantine-primary-color-light:#123248;--mantine-primary-color-light-hover:#1a4766;--mantine-primary-color-light-color:#e0f2fe;--mantine-primary-color-outline:#e0f2fe;--mantine-primary-color-outline-hover:#123248;--mantine-primary-color-contrast:#0369a1;
  --mantine-color-violet-filled:#e0f2fe;--mantine-color-violet-light:#123248;--mantine-color-violet-light-color:#e0f2fe;--mantine-color-violet-text:#e0f2fe;
  --mantine-color-indigo-filled:#e0f2fe;--mantine-color-indigo-light:#123248;--mantine-color-indigo-light-color:#e0f2fe;--mantine-color-indigo-text:#e0f2fe;
  --mantine-color-blue-filled:#e0f2fe;--mantine-color-blue-light:#123248;--mantine-color-blue-light-color:#e0f2fe;--mantine-color-blue-text:#e0f2fe;
}
.admin-dashboard[data-theme="dark"] .mantine-Button-root:not([data-variant]),.admin-dashboard[data-theme="dark"] .mantine-Button-root[data-variant="filled"]{--button-bg:#e0f2fe!important;--button-hover:#bae6fd!important;--button-color:#0369a1!important;box-shadow:none}
.admin-dashboard[data-theme="dark"] .mantine-Pagination-control[data-active]{border-color:#e0f2fe;background:#e0f2fe;color:#0369a1}

/* Dark mode: filled badges / indicators sit on cream, so their text must be dark */
.admin-dashboard[data-theme="dark"] .mantine-Badge-root:not([data-variant="light"]):not([data-variant="outline"]):not([data-variant="default"]):not([data-variant="dot"]){--badge-color:#0369a1!important}
.admin-dashboard[data-theme="dark"],.superadmin-shell[data-theme="dark"]{--indicator-text-color:#0369a1}
.admin-dashboard[data-theme="dark"] .admin-overview-line{stroke:#7dd3fc}
.admin-dashboard[data-theme="dark"] .admin-overview-bar{fill:#1a4766}
.admin-dashboard[data-theme="dark"] .admin-overview-bar.active{fill:#7dd3fc}
.admin-dashboard[data-theme="dark"] .admin-overview-dot{filter:brightness(2.4)}

/* Active navigation: the storefront's cream pill with dark text */
.admin-dashboard .admin-nav-link.active,.admin-dashboard[data-theme="dark"] .admin-nav-link.active{background:#e0f2fe;color:#0369a1;box-shadow:none}
.admin-dashboard .admin-nav-link.active svg{color:#0369a1}
.admin-dashboard .admin-nav-sublink.active{background:#e0f2fe;color:#0369a1}
.admin-dashboard .admin-nav-sublink.active .admin-nav-soon{background:#0369a11a;color:#0369a1}
.admin-dashboard .admin-nav-group-btn[data-has-active="true"]{color:#e0f2fe}
.admin-dashboard .admin-brand-mark{background:#e0f2fe;color:#0369a1;box-shadow:0 6px 16px #03121f55}
.admin-dashboard .admin-nav-search input:focus{border-color:#e0f2fe}
.superadmin-shell .superadmin-nav-link.active,.superadmin-shell .sa-sublink.active{background:#e0f2fe;color:#0369a1}
.superadmin-shell .superadmin-nav-link.active svg{color:#0369a1}
.superadmin-shell .sa-sublink.active .sa-soon{background:#0369a11a;color:#0369a1}
.superadmin-shell .sa-group-btn[data-has-active="true"]{color:#e0f2fe}
.superadmin-shell .superadmin-brand-mark{background:#e0f2fe;color:#0369a1}
.superadmin-shell .sa-search input:focus{border-color:#e0f2fe}
.superadmin-shell[data-theme="light"]{background:#f0f9ff}
.superadmin-shell .superadmin-topbar{background:#fff;border-bottom:1px solid #d9ebf7}

/* Sidebar skin: black in light mode, white in dark mode (admin, super admin, rider; also the super admin phone drawer) */
[data-theme="light"] .nv,.nv.nv-black{--nv-bg:#0a0d12;--nv-bg2:#10151c;--nv-text:#e6edf3;--nv-muted:#93a1b1;--nv-hover:#ffffff17;--nv-active-bg:#0ea5e9;--nv-active-text:#ffffff;--nv-line:#ffffff26;--nv-input:#ffffff12;--nv-pill:#ffffff24;--nv-pill-text:#cbd5e1;--nv-shadow:#00000059;--nv-mark-bg:#0ea5e9;--nv-mark-text:#fff}
[data-theme="dark"] .nv,.nv.nv-white{--nv-bg:#ffffff;--nv-bg2:#f8fafc;--nv-text:#1e293b;--nv-muted:#64748b;--nv-hover:#0ea5e91a;--nv-active-bg:#e0f2fe;--nv-active-text:#0369a1;--nv-line:#e2e8f0;--nv-input:#f1f5f9;--nv-pill:#e2e8f0;--nv-pill-text:#475569;--nv-shadow:#0000002e;--nv-mark-bg:#0ea5e9;--nv-mark-text:#fff}
.nv.admin-sidebar,.nv.superadmin-sidebar{background:linear-gradient(180deg,var(--nv-bg),var(--nv-bg2))!important;color:var(--nv-text)!important;border-right:1px solid var(--nv-line)!important;box-shadow:0 14px 34px var(--nv-shadow)!important;transition:background .45s ease,color .45s ease}
.nv .admin-brand,.nv .superadmin-brand,.nv .admin-brand-copy strong,.nv .sa-brand-copy strong{color:var(--nv-text)!important}
.nv .admin-brand-copy small,.nv .sa-brand-copy small,.nv .admin-nav-label,.nv .superadmin-nav-label,.nv .admin-sidebar-foot,.nv .superadmin-sidebar-foot{color:var(--nv-muted)!important}
.nv .admin-brand-mark,.nv .superadmin-brand-mark{background:var(--nv-mark-bg)!important;color:var(--nv-mark-text)!important;box-shadow:none!important}
.nv .admin-nav-link,.nv .superadmin-nav-link,.nv .admin-nav-group-btn,.nv .sa-group-btn{color:var(--nv-text)!important;background:transparent}
.nv .admin-nav-link:hover,.nv .superadmin-nav-link:hover,.nv .admin-nav-group-btn:hover,.nv .sa-group-btn:hover{background:var(--nv-hover)!important}
.nv .admin-nav-group-btn[data-has-active="true"],.nv .sa-group-btn[data-has-active="true"]{font-weight:600}
.nv .admin-nav-sublink,.nv .sa-sublink{color:var(--nv-muted)!important}
.nv .admin-nav-sublink:hover,.nv .sa-sublink:hover{color:var(--nv-text)!important;background:var(--nv-hover)!important}
.nv .admin-nav-link.active,.nv .superadmin-nav-link.active,.nv .admin-nav-sublink.active,.nv .sa-sublink.active{background:var(--nv-active-bg)!important;color:var(--nv-active-text)!important;box-shadow:none!important;font-weight:600}
.nv .admin-nav-link.active svg,.nv .superadmin-nav-link.active svg{color:var(--nv-active-text)!important}
.nv .admin-nav-sublist,.nv .sa-sublist{border-left-color:var(--nv-line)!important}
.nv .admin-nav-search input,.nv .sa-search input{background:var(--nv-input)!important;border:1px solid var(--nv-line)!important;color:var(--nv-text)!important}
.nv .admin-nav-search input::placeholder,.nv .sa-search input::placeholder{color:var(--nv-muted)}
.nv .admin-nav-search input:focus,.nv .sa-search input:focus{border-color:#0ea5e9!important}
.nv .admin-nav-search>svg,.nv .sa-search>svg,.nv .admin-nav-search button,.nv .sa-search button{color:var(--nv-muted)!important}
.nv .admin-nav-soon,.nv .sa-soon{background:var(--nv-pill)!important;color:var(--nv-pill-text)!important}
.nv .admin-nav-sublink.active .admin-nav-soon,.nv .sa-sublink.active .sa-soon{background:#ffffff33!important;color:inherit!important}
.nv .admin-logout:hover{color:#f87171!important;background:#ef44441f!important}

/* Dark mode: topbar icon buttons keep a dark hover background (the light one made the icon vanish) */
.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-ActionIcon-root:hover,.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-Button-root[data-variant="subtle"]:hover{background:#1a4766}
.superadmin-shell[data-theme="dark"] .superadmin-topbar .mantine-ActionIcon-root:hover{background:#1a4766}

/* Dark mode surfaces: one sky-navy palette for admin, super admin and rider */
.admin-dashboard[data-theme="dark"],.superadmin-shell[data-theme="dark"]{background:#0b1d2b}
.admin-dashboard[data-theme="dark"] .admin-main,.admin-dashboard[data-theme="dark"] .admin-topbar{background:#0b1d2b!important;border-color:#1f3f57!important}
.superadmin-shell[data-theme="dark"] .superadmin-topbar{background:#0b1d2bf2!important;border-bottom-color:#1f3f57!important}
.admin-dashboard[data-theme="dark"] .admin-panel,.admin-dashboard[data-theme="dark"] .admin-stat-card,.admin-dashboard[data-theme="dark"] .admin-overview-card,.admin-dashboard[data-theme="dark"] .admin-content .mantine-Paper-root[data-with-border],.superadmin-shell[data-theme="dark"] .admin-panel,.superadmin-shell[data-theme="dark"] .admin-stat-card,.superadmin-shell[data-theme="dark"] .mantine-Paper-root[data-with-border]{background:#10283a!important;border-color:#1f3f57!important}
.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-Text-root{color:#e8f4fc}

/* Sidebars still scroll with wheel, touch and keyboard, but never show a scrollbar (admin, super admin, rider, phone drawer) */
.admin-sidebar,.superadmin-sidebar,.sa-noscrollbar,.admin-dashboard .admin-sidebar,.superadmin-shell .superadmin-sidebar{scrollbar-width:none!important;-ms-overflow-style:none}
.admin-sidebar::-webkit-scrollbar,.superadmin-sidebar::-webkit-scrollbar,.sa-noscrollbar::-webkit-scrollbar,.sa-noscrollbar *::-webkit-scrollbar{width:0!important;height:0!important;display:none!important}

/* One account button for every portal, identical to the storefront's: photo, "My account", chevron, bordered pill */
.admin-dashboard .admin-account-trigger,.superadmin-shell .admin-account-trigger{height:44px;min-height:44px;padding:0 12px 0 6px!important;border:1px solid var(--kk-line)!important;border-radius:999px!important;background:#fff!important;box-shadow:none!important;color:var(--mantine-color-text)!important}
.admin-dashboard .admin-account-trigger:hover,.superadmin-shell .admin-account-trigger:hover{background:#f0f9ff!important}
.admin-dashboard .admin-account-trigger .mantine-Button-inner,.superadmin-shell .admin-account-trigger .mantine-Button-inner{gap:9px}
.admin-dashboard .admin-account-trigger .mantine-Button-label,.superadmin-shell .admin-account-trigger .mantine-Button-label{display:flex;align-items:center;gap:9px;margin:0}
.admin-dashboard .admin-account-trigger .mantine-Button-section,.superadmin-shell .admin-account-trigger .mantine-Button-section{margin:0;color:var(--mantine-color-dimmed)}
.admin-dashboard .admin-account-name,.superadmin-shell .admin-account-name{font-family:Inter,sans-serif;max-width:150px;overflow:hidden;color:var(--mantine-color-text)!important;font-size:13px;font-weight:500;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}
.admin-dashboard .admin-account-trigger .mantine-Avatar-root,.superadmin-shell .admin-account-trigger .mantine-Avatar-root{border:1px solid var(--kk-line);flex:none}
.admin-dashboard[data-theme="dark"] .admin-account-trigger,.superadmin-shell[data-theme="dark"] .admin-account-trigger{background:#10283a!important;border-color:#1f3f57!important}
.admin-dashboard[data-theme="dark"] .admin-account-trigger:hover,.superadmin-shell[data-theme="dark"] .admin-account-trigger:hover{background:#123248!important}
.admin-dashboard[data-theme="dark"] .admin-account-name,.superadmin-shell[data-theme="dark"] .admin-account-name{color:#e8f4fc!important}

/* Slightly wider sidebars (desktop and tablet; phones use the drawer) */
@media (min-width:821px){
  .admin-dashboard .admin-sidebar{width:248px}
  .admin-dashboard .admin-main{width:calc(100% - 248px);margin-left:248px}
  .superadmin-shell .superadmin-sidebar{width:276px}
  .superadmin-shell .superadmin-main{margin-left:276px}
}
@media (min-width:821px) and (max-width:1100px){
  .admin-dashboard .admin-sidebar{width:228px}
  .admin-dashboard .admin-main{width:calc(100% - 228px);margin-left:228px}
  .superadmin-shell .superadmin-sidebar{width:252px}
  .superadmin-shell .superadmin-main{margin-left:252px}
}

/* Headings and cards follow the storefront typography */
.admin-dashboard .admin-heading,.superadmin-shell .superadmin-topbar h2,.admin-dashboard .mantine-Title-root{font-family:Poppins,sans-serif}
.admin-dashboard .admin-stat-card,.admin-dashboard .admin-panel{border-radius:18px}
`;
