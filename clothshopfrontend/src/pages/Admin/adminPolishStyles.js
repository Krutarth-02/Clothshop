// One consistent, client-ready look for every admin / super admin page: tables, panels, inputs, buttons, badges, modals.
// Written against `.admin-dashboard`; the super admin shell reuses it with the class swapped (see SuperAdminDashboard.jsx).
export default `
.admin-dashboard{--pol-line:#ededed;--pol-head:#fbfbfb;--pol-ink:#111111;--pol-muted:#828282;--pol-accent:#1a1a1a}

/* ---- page headings ---- */
.admin-dashboard .admin-heading{font-size:clamp(24px,2.4vw,30px);font-weight:700;letter-spacing:-.6px;color:var(--pol-ink)}
.admin-dashboard .admin-eyebrow{color:#919191;font-size:10px;letter-spacing:1.2px}
.admin-dashboard .admin-heading-row{margin-bottom:22px;gap:16px;flex-wrap:wrap}

/* ---- panels / cards ---- */
.admin-dashboard .mantine-Paper-root[data-with-border]{border-color:var(--pol-line);border-radius:16px;box-shadow:0 6px 18px #2626260a}
.admin-dashboard .admin-panel{padding:18px 20px}
.admin-dashboard .admin-panel-heading h2{font-size:15px;font-weight:700;color:var(--pol-ink)}

/* ---- tables ---- */
.admin-dashboard .mantine-Table-table{--table-border-color:#f4f4f4;font-size:13px}
.admin-dashboard .mantine-Table-thead th{padding:13px 14px;border-bottom:1px solid var(--pol-line);background:var(--pol-head);color:#535353;font-size:12.5px;font-weight:650;white-space:nowrap}
.admin-dashboard .mantine-Table-thead th:first-child{border-top-left-radius:10px}
.admin-dashboard .mantine-Table-thead th:last-child{border-top-right-radius:10px}
.admin-dashboard .mantine-Table-td{padding:11px 14px;vertical-align:middle}
.admin-dashboard .mantine-Table-tbody tr:hover{background:#fbfbfb}
.admin-dashboard .mantine-Table-tbody tr:last-child td{border-bottom:0}

/* ---- form controls ---- */
.admin-dashboard .mantine-Input-input,.admin-dashboard .mantine-Select-input,.admin-dashboard .mantine-NumberInput-input,.admin-dashboard .mantine-Textarea-input,.admin-dashboard .mantine-TagsInput-input{border-color:var(--pol-line);border-radius:10px;font-size:13px}
.admin-dashboard .mantine-Input-input:not(textarea):not([data-size="xs"]){min-height:38px}
.admin-dashboard .mantine-Input-input:focus,.admin-dashboard .mantine-Input-input:focus-within,.admin-dashboard .mantine-Select-input:focus{border-color:#b3b3b3;box-shadow:0 0 0 3px #1a1a1a1a}
.admin-dashboard .mantine-InputWrapper-label{margin-bottom:4px;color:#535353;font-size:12.5px;font-weight:600}

/* ---- buttons ---- */
.admin-dashboard .mantine-Button-root{border-radius:10px;font-weight:600;transition:background .15s,border-color .15s,transform .1s}
.admin-dashboard .mantine-Button-root:active{transform:translateY(1px)}
.admin-dashboard .mantine-Button-root[data-variant="filled"][data-color="dark"]{background:var(--pol-accent)}
.admin-dashboard .mantine-Button-root[data-variant="filled"][data-color="dark"]:hover{background:#111111}
.admin-dashboard .mantine-ActionIcon-root{border-radius:9px}

/* ---- badges, pagination, modals, tabs ---- */
.admin-dashboard .mantine-Badge-root{border-radius:8px;font-weight:600;text-transform:none;letter-spacing:0}
.admin-dashboard .mantine-Pagination-control{border-color:var(--pol-line);border-radius:10px}
.mantine-Modal-content{border-radius:16px}
.mantine-Modal-title{font-size:16px;font-weight:700}
.admin-dashboard .mantine-Tabs-tab{font-weight:600}
.admin-dashboard .mantine-Accordion-item{border-color:var(--pol-line);border-radius:12px}

/* ---- dark theme ---- */
.admin-dashboard[data-theme="dark"]{--pol-line:#3b3b3b;--pol-head:#222222;--pol-ink:#f1f1f1;--pol-muted:#acacac}
.admin-dashboard[data-theme="dark"] .mantine-Table-table{--table-border-color:#313131}
.admin-dashboard[data-theme="dark"] .mantine-Table-thead th{color:#bcbcbc}
.admin-dashboard[data-theme="dark"] .mantine-Table-tbody tr:hover{background:#2e2e2e}
.admin-dashboard[data-theme="dark"] .mantine-InputWrapper-label{color:#bcbcbc}
.admin-dashboard[data-theme="dark"] .mantine-Paper-root[data-with-border]{background:#252525}

@media (max-width:560px){.admin-dashboard .admin-heading-row{margin-bottom:16px}.admin-dashboard .mantine-Table-td,.admin-dashboard .mantine-Table-thead th{padding:10px}}
`;
