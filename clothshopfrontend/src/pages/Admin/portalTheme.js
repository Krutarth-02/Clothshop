// Shared look for the admin, super admin and delivery portals. It follows the storefront: deep forest green,
// cream accents, dark buttons. Applied last, after each portal's own styles.
export default `
.admin-dashboard,.superadmin-shell{
  --admin-ink:#111111;--admin-muted:#767676;--admin-line:#e8e8e8;--admin-purple:#111111;--admin-green:#19aa78;--kk-line:#e8e8e8;
  --mantine-primary-color-filled:#111111;--mantine-primary-color-filled-hover:#111111;--mantine-primary-color-light:#f1f1f1;--mantine-primary-color-light-hover:#e6e6e6;--mantine-primary-color-light-color:#111111;--mantine-primary-color-outline:#111111;--mantine-primary-color-outline-hover:#f1f1f1;
  --mantine-color-violet-filled:#111111;--mantine-color-violet-filled-hover:#111111;--mantine-color-violet-light:#f1f1f1;--mantine-color-violet-light-hover:#e6e6e6;--mantine-color-violet-light-color:#111111;--mantine-color-violet-outline:#111111;--mantine-color-violet-text:#111111;
  --mantine-color-indigo-filled:#111111;--mantine-color-indigo-filled-hover:#111111;--mantine-color-indigo-light:#f1f1f1;--mantine-color-indigo-light-hover:#e6e6e6;--mantine-color-indigo-light-color:#111111;--mantine-color-indigo-outline:#111111;--mantine-color-indigo-text:#111111;
  --mantine-color-blue-filled:#111111;--mantine-color-blue-filled-hover:#111111;--mantine-color-blue-light:#f1f1f1;--mantine-color-blue-light-hover:#e6e6e6;--mantine-color-blue-light-color:#111111;--mantine-color-blue-outline:#111111;--mantine-color-blue-text:#111111;
}
.admin-dashboard[data-theme="dark"],.superadmin-shell[data-theme="dark"]{
  --admin-ink:#f2f2f2;--admin-muted:#b5b5b5;--admin-line:#3b3b3b;--kk-line:#3b3b3b;
  --mantine-primary-color-filled:#f1f1f1;--mantine-primary-color-filled-hover:#e0e0e0;--mantine-primary-color-light:#2d2d2d;--mantine-primary-color-light-hover:#404040;--mantine-primary-color-light-color:#f1f1f1;--mantine-primary-color-outline:#f1f1f1;--mantine-primary-color-outline-hover:#2d2d2d;--mantine-primary-color-contrast:#111111;
  --mantine-color-violet-filled:#f1f1f1;--mantine-color-violet-light:#2d2d2d;--mantine-color-violet-light-color:#f1f1f1;--mantine-color-violet-text:#f1f1f1;
  --mantine-color-indigo-filled:#f1f1f1;--mantine-color-indigo-light:#2d2d2d;--mantine-color-indigo-light-color:#f1f1f1;--mantine-color-indigo-text:#f1f1f1;
  --mantine-color-blue-filled:#f1f1f1;--mantine-color-blue-light:#2d2d2d;--mantine-color-blue-light-color:#f1f1f1;--mantine-color-blue-text:#f1f1f1;
}
.admin-dashboard[data-theme="dark"] .mantine-Button-root:not([data-variant]),.admin-dashboard[data-theme="dark"] .mantine-Button-root[data-variant="filled"]{--button-bg:#f1f1f1!important;--button-hover:#e0e0e0!important;--button-color:#111111!important;box-shadow:none}
.admin-dashboard[data-theme="dark"] .mantine-Pagination-control[data-active]{border-color:#f1f1f1;background:#f1f1f1;color:#111111}

/* Dark mode: filled badges / indicators sit on cream, so their text must be dark */
.admin-dashboard[data-theme="dark"] .mantine-Badge-root:not([data-variant="light"]):not([data-variant="outline"]):not([data-variant="default"]):not([data-variant="dot"]){--badge-color:#111111!important}
.admin-dashboard[data-theme="dark"],.superadmin-shell[data-theme="dark"]{--indicator-text-color:#111111}
.admin-dashboard[data-theme="dark"] .admin-overview-line{stroke:#bdbdbd}
.admin-dashboard[data-theme="dark"] .admin-overview-bar{fill:#404040}
.admin-dashboard[data-theme="dark"] .admin-overview-bar.active{fill:#bdbdbd}
.admin-dashboard[data-theme="dark"] .admin-overview-dot{filter:brightness(2.4)}

/* Active navigation: the storefront's cream pill with dark text */
.admin-dashboard .admin-nav-link.active,.admin-dashboard[data-theme="dark"] .admin-nav-link.active{background:#f1f1f1;color:#111111;box-shadow:none}
.admin-dashboard .admin-nav-link.active svg{color:#111111}
.admin-dashboard .admin-nav-sublink.active{background:#f1f1f1;color:#111111}
.admin-dashboard .admin-nav-sublink.active .admin-nav-soon{background:#1111111a;color:#111111}
.admin-dashboard .admin-nav-group-btn[data-has-active="true"]{color:#f1f1f1}
.admin-dashboard .admin-brand-mark{background:#f1f1f1;color:#111111;box-shadow:0 6px 16px #11111155}
.admin-dashboard .admin-nav-search input:focus{border-color:#f1f1f1}
.superadmin-shell .superadmin-nav-link.active,.superadmin-shell .sa-sublink.active{background:#f1f1f1;color:#111111}
.superadmin-shell .superadmin-nav-link.active svg{color:#111111}
.superadmin-shell .sa-sublink.active .sa-soon{background:#1111111a;color:#111111}
.superadmin-shell .sa-group-btn[data-has-active="true"]{color:#f1f1f1}
.superadmin-shell .superadmin-brand-mark{background:#f1f1f1;color:#111111}
.superadmin-shell .sa-search input:focus{border-color:#f1f1f1}
.superadmin-shell[data-theme="light"]{background:#f6f6f6}
.superadmin-shell .superadmin-topbar{background:#fff;border-bottom:1px solid #e8e8e8}

/* Sidebar skin: black in light mode, white in dark mode (admin, super admin, rider; also the super admin phone drawer) */
[data-theme="light"] .nv,.nv.nv-white{--nv-bg:#f8f9fb;--nv-bg2:#f8f9fb;--nv-text:#374151;--nv-muted:#6b7280;--nv-hover:#eef0f4;--nv-active-bg:#ffffff;--nv-active-text:#111111;--nv-line:#eceef2;--nv-input:#ffffff;--nv-pill:#eceef2;--nv-pill-text:#6b7280;--nv-shadow:#0000;--nv-mark-bg:#111111;--nv-mark-text:#fff}
[data-theme="dark"] .nv,.nv.nv-black{--nv-bg:#0e0e0e;--nv-bg2:#161616;--nv-text:#ededed;--nv-muted:#a2a2a2;--nv-hover:#ffffff17;--nv-active-bg:#2b2b2b;--nv-active-text:#ffffff;--nv-line:#ffffff26;--nv-input:#ffffff12;--nv-pill:#ffffff24;--nv-pill-text:#d6d6d6;--nv-shadow:#00000059;--nv-mark-bg:#2b2b2b;--nv-mark-text:#fff}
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
.nv .admin-nav-search input:focus,.nv .sa-search input:focus{border-color:#2b2b2b!important}
.nv .admin-nav-search>svg,.nv .sa-search>svg,.nv .admin-nav-search button,.nv .sa-search button{color:var(--nv-muted)!important}
.nv .admin-nav-soon,.nv .sa-soon{background:var(--nv-pill)!important;color:var(--nv-pill-text)!important}
.nv .admin-nav-sublink.active .admin-nav-soon,.nv .sa-sublink.active .sa-soon{background:#ffffff33!important;color:inherit!important}
.nv .admin-logout:hover{color:#f87171!important;background:#ef44441f!important}

/* Dark mode: topbar icon buttons keep a dark hover background (the light one made the icon vanish) */
.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-ActionIcon-root:hover,.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-Button-root[data-variant="subtle"]:hover{background:#404040}
.superadmin-shell[data-theme="dark"] .superadmin-topbar .mantine-ActionIcon-root:hover{background:#404040}

/* Dark mode surfaces: one sky-navy palette for admin, super admin and rider */
.admin-dashboard[data-theme="dark"],.superadmin-shell[data-theme="dark"]{background:#1b1b1b}
.admin-dashboard[data-theme="dark"] .admin-main,.admin-dashboard[data-theme="dark"] .admin-topbar{background:#1b1b1b!important;border-color:#3b3b3b!important}
.superadmin-shell[data-theme="dark"] .superadmin-topbar{background:#1b1b1bf2!important;border-bottom-color:#3b3b3b!important}
.admin-dashboard[data-theme="dark"] .admin-panel,.admin-dashboard[data-theme="dark"] .admin-stat-card,.admin-dashboard[data-theme="dark"] .admin-overview-card,.admin-dashboard[data-theme="dark"] .admin-content .mantine-Paper-root[data-with-border],.superadmin-shell[data-theme="dark"] .admin-panel,.superadmin-shell[data-theme="dark"] .admin-stat-card,.superadmin-shell[data-theme="dark"] .mantine-Paper-root[data-with-border]{background:#252525!important;border-color:#3b3b3b!important}
.admin-dashboard[data-theme="dark"] .admin-top-actions .mantine-Text-root{color:#f2f2f2}

/* Sidebars still scroll with wheel, touch and keyboard, but never show a scrollbar (admin, super admin, rider, phone drawer) */
.admin-sidebar,.superadmin-sidebar,.sa-noscrollbar,.admin-dashboard .admin-sidebar,.superadmin-shell .superadmin-sidebar{scrollbar-width:none!important;-ms-overflow-style:none}
.admin-sidebar::-webkit-scrollbar,.superadmin-sidebar::-webkit-scrollbar,.sa-noscrollbar::-webkit-scrollbar,.sa-noscrollbar *::-webkit-scrollbar{width:0!important;height:0!important;display:none!important}

/* One account button for every portal, identical to the storefront's: photo, "My account", chevron, bordered pill */
.admin-dashboard .admin-account-trigger,.superadmin-shell .admin-account-trigger{height:44px;min-height:44px;padding:0 12px 0 6px!important;border:1px solid var(--kk-line)!important;border-radius:999px!important;background:#fff!important;box-shadow:none!important;color:var(--mantine-color-text)!important}
.admin-dashboard .admin-account-trigger:hover,.superadmin-shell .admin-account-trigger:hover{background:#f6f6f6!important}
.admin-dashboard .admin-account-trigger .mantine-Button-inner,.superadmin-shell .admin-account-trigger .mantine-Button-inner{gap:9px}
.admin-dashboard .admin-account-trigger .mantine-Button-label,.superadmin-shell .admin-account-trigger .mantine-Button-label{display:flex;align-items:center;gap:9px;margin:0}
.admin-dashboard .admin-account-trigger .mantine-Button-section,.superadmin-shell .admin-account-trigger .mantine-Button-section{margin:0;color:var(--mantine-color-dimmed)}
.admin-dashboard .admin-account-name,.superadmin-shell .admin-account-name{font-family:Inter,sans-serif;max-width:150px;overflow:hidden;color:var(--mantine-color-text)!important;font-size:13px;font-weight:500;line-height:1.2;text-overflow:ellipsis;white-space:nowrap}
.admin-dashboard .admin-account-trigger .mantine-Avatar-root,.superadmin-shell .admin-account-trigger .mantine-Avatar-root{border:1px solid var(--kk-line);flex:none}
.admin-dashboard[data-theme="dark"] .admin-account-trigger,.superadmin-shell[data-theme="dark"] .admin-account-trigger{background:#252525!important;border-color:#3b3b3b!important}
.admin-dashboard[data-theme="dark"] .admin-account-trigger:hover,.superadmin-shell[data-theme="dark"] .admin-account-trigger:hover{background:#2d2d2d!important}
.admin-dashboard[data-theme="dark"] .admin-account-name,.superadmin-shell[data-theme="dark"] .admin-account-name{color:#f2f2f2!important}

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
