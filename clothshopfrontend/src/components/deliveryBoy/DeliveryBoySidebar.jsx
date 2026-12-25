import { createElement } from "react";
import { Link, useLocation } from "react-router-dom";
import { Bike, LayoutDashboard, LogOut, Truck, UserRound, Wallet } from "lucide-react";

const menuItems = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/delivery-boy/dashboard" },
  { label: "My Deliveries", icon: Truck, to: "/delivery-boy/deliveries" },
  { label: "Earnings", icon: Wallet, to: "/delivery-boy/earnings" },
];

const DeliveryBoySidebar = ({ open, onNavigate, onSignOut, signingOut, riderName }) => {
  const { pathname } = useLocation();
  const link = ({ label, icon, to }) => (
    <Link key={to} to={to} onClick={onNavigate} className={`admin-nav-link${pathname.startsWith(to) ? " active" : ""}`}>
      {createElement(icon, { size: 18, strokeWidth: 1.8 })}<span>{label}</span>
    </Link>
  );
  return (
    <aside className={`admin-sidebar nv${open ? " is-open" : ""}`}>
      <Link to="/delivery-boy/dashboard" className="admin-brand" onClick={onNavigate}>
        <span className="admin-brand-mark"><Bike size={19} /></span>
        <span className="admin-brand-copy"><strong>Delivery Partner</strong><small>Rider Panel</small></span>
      </Link>
      <div className="admin-nav-label">GENERAL</div>
      <nav className="admin-nav" aria-label="Delivery navigation">{menuItems.map(link)}</nav>
      <div className="admin-nav-label account-label">ACCOUNT</div>
      <nav className="admin-nav" aria-label="Account navigation">
        {link({ label: "My Profile", icon: UserRound, to: "/delivery-boy/profile" })}
        <button type="button" disabled={signingOut} className="admin-nav-link admin-logout" onClick={onSignOut}>
          <LogOut size={18} strokeWidth={1.8} /><span>{signingOut ? "Signing out…" : "Sign out"}</span>
        </button>
      </nav>
      <div className="admin-sidebar-foot">Signed in · {riderName || "Rider"}</div>
    </aside>
  );
};

export default DeliveryBoySidebar;
