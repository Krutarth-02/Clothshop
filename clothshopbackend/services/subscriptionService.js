const { PLANS, LEGACY_PLAN } = require("../config/plans");

const DAY = 24 * 60 * 60 * 1000;

// Turns the stored plan fields into what the app should enforce right now.
//  - no stored plan            -> legacy store: full access (Business) until a super admin assigns one
//  - paid plan past its expiry -> falls back to the Free plan's features
//  - Free plan past its expiry -> locked: no plan features at all
const resolveSubscription = (workspace, now = new Date()) => {
  const stored = workspace?.subscription || {};
  const legacy = !stored.plan || !PLANS[stored.plan];
  const plan = legacy ? LEGACY_PLAN : stored.plan;
  const expiresAt = stored.expiresAt ? new Date(stored.expiresAt) : null;
  const expired = Boolean(expiresAt && expiresAt.getTime() <= now.getTime());

  let effectivePlan = plan;
  let locked = false;
  if (expired) {
    if (plan === "free") { effectivePlan = null; locked = true; }
    else effectivePlan = "free";
  }
  const definition = effectivePlan ? PLANS[effectivePlan] : null;

  return {
    plan,
    planName: PLANS[plan].name,
    status: expired ? "expired" : "active",
    legacy,
    startedAt: stored.startedAt || workspace?.createdAt || null,
    expiresAt,
    billingCycle: stored.billingCycle || null,
    daysLeft: expiresAt && !expired ? Math.ceil((expiresAt.getTime() - now.getTime()) / DAY) : null,
    effectivePlan,
    effectivePlanName: definition?.name || null,
    locked,
    limits: definition?.limits || null,
    features: definition ? definition.features : [],
  };
};

// Workspace document (or plain object) with the resolved subscription attached.
const withSubscription = (workspace) => {
  const plain = typeof workspace.toObject === "function" ? workspace.toObject() : { ...workspace };
  return { ...plain, subscription: resolveSubscription(plain) };
};

module.exports = { resolveSubscription, withSubscription };
