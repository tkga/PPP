import {
  Home, ClipboardList, Users, Gamepad2, Wallet, BarChart3, Settings,
  Trash2, Star, ChevronLeft, ChevronRight, Menu, X, Download, NotebookPen,
} from "lucide-react";

const NAV = [
  { key: "dashboard", label: "หน้าหลัก", icon: Home },
  { key: "orders", label: "ออเดอร์", icon: ClipboardList, badge: "pendingPayment" },
  { key: "customers", label: "ลูกค้า", icon: Users },
  { key: "accounts", label: "ไอดีเกม", icon: Gamepad2 },
  { key: "finance", label: "การเงิน", icon: Wallet },
  { key: "ledger", label: "บันทึก", icon: NotebookPen },
  { key: "reports", label: "รายงาน", icon: BarChart3 },
  { key: "settings", label: "ตั้งค่า", icon: Settings },
];

const THAI_MONTHS = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

export function thaiMonthLabel(key) {
  const [y, m] = String(key || "").split("-");
  if (!y || !m) return "-";
  return `${THAI_MONTHS[Number(m) - 1]} ${Number(y) + 543}`;
}

export default function Sidebar({ tab, go, data, stats, onTrash, onFeatured, open, onClose }) {
  const shopName = data?.settings?.shopName || "Pokémon GO Shop";
  const logo = data?.settings?.logoDataUrl;
  const counts = {
    pendingPayment: stats?.pendingPayment || 0,
    customers: data?.customers?.length || 0,
    accounts: data?.gameAccounts?.length || 0,
  };

  return (
    <aside className={"pgs-side" + (open ? " open" : "")}>
      <div className="pgs-side-brand">
        {logo
          ? <img src={logo} className="pgs-side-logo" alt="" />
          : <div className="pgs-side-logo pgs-side-logo-fallback">🔴</div>}
        <div className="pgs-side-brand-txt">
          <div className="pgs-side-brand-name">{shopName}</div>
          <div className="pgs-side-brand-sub">ระบบจัดการร้าน</div>
        </div>
        <button className="pgs-side-close" onClick={onClose}><X size={18} /></button>
      </div>

      <nav className="pgs-side-nav">
        {NAV.map(n => {
          const Icon = n.icon;
          const badge = n.badge ? counts[n.badge] : 0;
          return (
            <button
              key={n.key}
              className={"pgs-side-item" + (tab === n.key ? " on" : "")}
              onClick={() => { go(n.key); onClose?.(); }}
            >
              <Icon size={18} />
              <span className="pgs-side-label">{n.label}</span>
              {badge > 0 && <span className="pgs-side-badge">{badge}</span>}
            </button>
          );
        })}
      </nav>

      <div className="pgs-side-sep" />

      <nav className="pgs-side-nav">
        <button className="pgs-side-item" onClick={() => { onFeatured?.(); onClose?.(); }}>
          <Star size={18} /><span className="pgs-side-label">สินค้าแนะนำ</span>
        </button>
        <button className="pgs-side-item" onClick={() => { onTrash?.(); onClose?.(); }}>
          <Trash2 size={18} /><span className="pgs-side-label">ถังขยะ</span>
        </button>
      </nav>

      <div className="pgs-side-foot">
        <div className="pgs-side-foot-line">ข้อมูลอยู่ในเครื่องนี้เครื่องเดียว</div>
        <div className="pgs-side-foot-sub">ควรกด Backup เป็นประจำทุกสัปดาห์</div>
      </div>
    </aside>
  );
}

export function TopBar({ title, sub, monthKey, onPrevMonth, onNextMonth, onMenu, onBackup, logo }) {
  return (
    <header className="pgs-top">
      <div className="pgs-top-left">
        <button className="pgs-top-menu" onClick={onMenu}><Menu size={20} /></button>
        <div>
          <div className="pgs-top-title">{title}</div>
          {sub ? <div className="pgs-top-sub">{sub}</div> : null}
        </div>
      </div>
      <div className="pgs-top-right">
        <button className="pgs-top-btn" onClick={onBackup} title="Backup ข้อมูล"><Download size={17} /></button>
        {logo ? <img src={logo} className="pgs-top-avatar" alt="" /> : <div className="pgs-top-avatar fb">🔴</div>}
        <div className="pgs-month-nav">
          <button onClick={onPrevMonth}><ChevronLeft size={16} /></button>
          <span>{thaiMonthLabel(monthKey)}</span>
          <button onClick={onNextMonth}><ChevronRight size={16} /></button>
        </div>
      </div>
    </header>
  );
}
