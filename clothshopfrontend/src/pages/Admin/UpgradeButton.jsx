import { Crown } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useT } from "../../i18n/i18n";

const css = `
.upgrade-btn{position:relative;display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 15px;border:0;border-radius:999px;background:linear-gradient(135deg,#333,#000);color:#fff;font:inherit;font-size:12.5px;font-weight:650;white-space:nowrap;cursor:pointer;box-shadow:0 6px 16px #00000033;animation:upgrade-ring 2.2s ease-out infinite;transition:transform .2s}
.upgrade-btn:hover{transform:translateY(-1px);animation-play-state:paused}
.upgrade-btn:focus-visible{outline:2px solid #111;outline-offset:2px}
.upgrade-btn svg{color:#fcd34d;animation:upgrade-crown 2s ease-in-out infinite}
.upgrade-btn[data-urgent="true"]{background:linear-gradient(135deg,#b91c1c,#7f1d1d);animation-name:upgrade-ring-red}
.upgrade-btn[data-urgent="true"] svg{color:#fff}
.upgrade-btn small{padding:1px 7px;border-radius:999px;background:#ffffff26;font-size:10.5px;font-weight:600}
.admin-dashboard[data-theme="dark"] .upgrade-btn{background:#fff;color:#111}
@keyframes upgrade-ring{0%{box-shadow:0 6px 16px #00000033,0 0 0 0 #11111166}70%{box-shadow:0 6px 16px #00000033,0 0 0 10px #11111100}100%{box-shadow:0 6px 16px #00000033,0 0 0 0 #11111100}}
@keyframes upgrade-ring-red{0%{box-shadow:0 6px 16px #7f1d1d44,0 0 0 0 #dc262699}70%{box-shadow:0 6px 16px #7f1d1d44,0 0 0 10px #dc262600}100%{box-shadow:0 6px 16px #7f1d1d44,0 0 0 0 #dc262600}}
@keyframes upgrade-crown{0%,100%{transform:rotate(0)}30%{transform:rotate(-14deg) scale(1.15)}65%{transform:rotate(10deg)}}
@media (max-width:700px){.upgrade-btn span.upgrade-label{display:none}.upgrade-btn{padding:0 11px}}
@media (prefers-reduced-motion:reduce){.upgrade-btn,.upgrade-btn svg{animation:none}}
`;

// Shown in the top bar for stores on the Free plan, or on any plan that is close to (or past) its end date.
export default function UpgradeButton({ subscription }) {
  const navigate = useNavigate();
  const t = useT();
  if (!subscription || subscription.legacy) return null;
  const expired = subscription.status === "expired";
  const soon = subscription.daysLeft != null && subscription.daysLeft <= 7;
  const free = subscription.plan === "free" || subscription.effectivePlan === "free" || subscription.locked;
  if (!free && !soon && !expired) return null;

  const urgent = expired || soon;
  const label = t(expired ? "Renew plan" : free ? "Upgrade" : "Renew");
  const note = expired ? t("Expired") : soon ? (subscription.daysLeft <= 1 ? t("Ends today") : t("{n} days left", { n: subscription.daysLeft })) : null;
  return (
    <>
      <style>{css}</style>
      <button type="button" className="upgrade-btn" data-urgent={urgent} onClick={() => navigate("/admin/billing-upgrade-plan")} aria-label={`${label}${note ? `, ${note}` : ""}`}>
        <Crown size={15} aria-hidden="true" /><span className="upgrade-label">{label}</span>{note && <small>{note}</small>}
      </button>
    </>
  );
}
