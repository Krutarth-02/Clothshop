// Clean "store dashboard" look for light mode: pale sidebar with an outlined active item, breadcrumb bar,
// white bordered cards. Applied after every other admin style; dark mode keeps its own look.
const S = '.admin-dashboard[data-theme="light"]';
const SA = '.superadmin-shell[data-theme="light"]';

export const adminStellar = `
${S}{background:#fff}
${S} .admin-sidebar{background:#f8f9fb;color:#374151;border-right:1px solid #eceef2;box-shadow:none;padding:18px 14px 14px}
${S} .admin-brand{color:#111}
${S} .admin-brand-mark{background:#111;color:#fff;border-radius:10px;box-shadow:none}
${S} .admin-brand-copy small{color:#6b7280}
${S} .admin-nav-search input{border:1px solid #e5e7eb;border-radius:10px;color:#111;background:#fff;padding-right:46px}
${S} .admin-nav-search input::placeholder{color:#9ca3af}
${S} .admin-nav-search input:focus{border-color:#9ca3af;background:#fff;box-shadow:0 0 0 3px #1111110d}
${S} .admin-nav-search>svg{color:#9ca3af}
${S} .admin-nav-search button{color:#6b7280;right:34px}
${S} .admin-nav-kbd{position:absolute;right:8px;top:8px;padding:2px 6px;border:1px solid #e5e7eb;border-radius:6px;color:#6b7280;background:#f9fafb;font-size:10px;line-height:1.3;pointer-events:none}
.admin-nav-section{margin:16px 10px 6px;color:#9aa0ab;font-size:10px;font-weight:600;letter-spacing:.1em}
${S} .admin-nav-link,${S} .admin-nav-group-btn{min-height:38px;border:1px solid transparent;border-radius:10px;color:#4b5563;font-weight:500}
${S} .admin-nav-link:hover,${S} .admin-nav-group-btn:hover{color:#111;background:#eef0f4}
${S} .admin-nav-link.active,${S} a.admin-nav-group-btn.active{color:#111;background:#fff;border-color:#e2e5ea;box-shadow:0 1px 2px #0000000d;font-weight:600}
${S} .admin-nav-group-btn[data-has-active="true"]{color:#111;background:#fff;border-color:#e2e5ea;font-weight:600}
${S} .admin-nav-link.active svg{color:#111}
${S} .admin-nav-sublist{border-left-color:#e5e7eb}
${S} .admin-nav-sublink{color:#6b7280}
${S} .admin-nav-sublink:hover{color:#111;background:#eef0f4}
${S} .admin-nav-sublink.active{color:#111;background:#fff;border:1px solid #e2e5ea;box-shadow:0 1px 2px #0000000d}
${S} .admin-nav-soon{color:#6b7280;background:#eceef2}
${S} .admin-nav-empty,${S} .admin-sidebar-foot{color:#9aa0ab}
${S} .admin-logout:hover{color:#dc2626;background:#fee2e2}
${S} .admin-main{background:#fff}
${S} .admin-topbar{height:64px;background:#fff;border-bottom:1px solid #eceef2;grid-template-columns:minmax(0,1fr) minmax(0,580px) minmax(max-content,1fr)}
${S} .admin-search{height:38px;border:1px solid #e5e7eb;border-radius:10px;box-shadow:none;background:#fff}
${S} .admin-account-trigger{min-height:38px;border-radius:10px}

.admin-crumb strong{overflow:hidden;color:#111;font-weight:600;text-overflow:ellipsis}
.admin-dashboard[data-theme="dark"] .admin-crumb{color:#9ca3af}.admin-dashboard[data-theme="dark"] .admin-crumb strong{color:#fff}
${S} .admin-content{background:#fff}
${S} .admin-heading{font-weight:650;letter-spacing:-.02em}
${S} .admin-panel,${S} .admin-stat-card{border:1px solid #eceef2;border-radius:14px;box-shadow:0 1px 2px #0000000a;background:#fff}
${S} .mantine-Paper-root[data-with-border],${S} .mantine-Card-root[data-with-border]{border-color:#eceef2;border-radius:14px}
${S} .mantine-Table-thead th{color:#6b7280;background:#f9fafb;font-weight:600}
${S} .mantine-Table-tbody tr:hover{background:#f9fafb}
${S} .mantine-Button-root[data-variant="default"]{border-color:#e5e7eb;border-radius:10px}
/* Menu labels stay on one line (full text on hover) so every row has the same height */
.admin-dashboard .admin-nav-group-btn,.admin-dashboard .admin-nav-link{min-height:40px;gap:10px;padding-left:11px;padding-right:9px;font-size:12.5px}
.admin-dashboard .admin-nav-group-btn span,.admin-dashboard .admin-nav-link span,.admin-dashboard .admin-nav-sublink span.label{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;overflow-wrap:normal;line-height:1.2}
.admin-dashboard .admin-nav-group-btn svg:first-child,.admin-dashboard .admin-nav-link svg:first-child{flex:none}
@media (min-width:821px){
  ${S} .admin-sidebar{width:252px}
  ${S} .admin-main{width:calc(100% - 252px);margin-left:252px}
}
@media (max-width:820px){.admin-crumb{display:none}}
`;

export const superAdminStellar = `
${SA}{background:#fff}
.superadmin-shell .sa-group-btn span,.superadmin-shell .sa-flat>span:not(.sa-soon),.superadmin-shell .sa-sublink .label{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;overflow-wrap:normal}
${SA} .superadmin-sidebar{background:#f8f9fb;color:#374151;border-right:1px solid #eceef2}
${SA} .superadmin-brand{color:#111}
${SA} .superadmin-brand-mark{background:#111;color:#fff}
${SA} .sa-brand-copy small{color:#6b7280}
${SA} .superadmin-nav-label,${SA} .sa-section-label{color:#9aa0ab}
${SA} .sa-search input{border:1px solid #e5e7eb;color:#111;background:#fff}
${SA} .sa-search input::placeholder{color:#9ca3af}
${SA} .sa-search input:focus{border-color:#9ca3af;background:#fff}
${SA} .sa-search>svg{color:#9ca3af}
${SA} .sa-search button{color:#6b7280}
${SA} .superadmin-nav-link,${SA} .sa-group-btn{border:1px solid transparent;border-radius:10px;color:#4b5563}
${SA} .superadmin-nav-link:hover,${SA} .sa-group-btn:hover{color:#111;background:#eef0f4}
${SA} .superadmin-nav-link.active,${SA} .sa-group-btn[data-has-active="true"]{color:#111;background:#fff;border-color:#e2e5ea;box-shadow:0 1px 2px #0000000d;font-weight:600}
${SA} .sa-sublist{border-left-color:#e5e7eb}
${SA} .sa-sublink{color:#6b7280}
${SA} .sa-sublink:hover{color:#111;background:#eef0f4}
${SA} .sa-sublink.active{color:#111;background:#fff;border:1px solid #e2e5ea;box-shadow:0 1px 2px #0000000d}
${SA} .sa-soon,${SA} .sa-empty{color:#6b7280;background:#eceef2}
${SA} .superadmin-sidebar-foot{color:#9aa0ab}
${SA} .superadmin-topbar{background:#fffffff2;border-bottom:1px solid #eceef2}
${SA} .admin-panel,${SA} .admin-stat-card{border:1px solid #eceef2;border-radius:14px;box-shadow:0 1px 2px #0000000a;background:#fff}
${SA} .mantine-Paper-root[data-with-border],${SA} .mantine-Card-root[data-with-border]{border-color:#eceef2;border-radius:14px}
${SA} .mantine-Table-thead th{color:#6b7280;background:#f9fafb;font-weight:600}
`;
