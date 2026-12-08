import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  Download,
  AlertTriangle,
  NotebookPen,
} from "lucide-react";
import * as XLSX from "xlsx";
import { idbStorage, migrateFromLocalStorage } from "./idb.js";

const storage = idbStorage;
import { requestAccessToken, disconnectGoogle, fetchGoogleProfile, ensureSpreadsheet, ensureDriveFolder, syncAll } from "./googleSync.js";
import { STORAGE_KEY, ORDER_TYPES, PAYMENT_STATUS, TRADE_STATUS, HIRE_STATUS, INVEST_TYPES, POKEMON_VARIANTS, HIRE_MODES } from "./constants.js";
import { emptyData, genId, orderCodeFromCounter, todayStr, daysBetween, clamp0, applyAppIcon, orderBalance, migrateData, adjustStock, updateStockPrice, pushTrash, pushStockMovement, ensureProductCode, toggleFeatured, applyFeaturedOrder } from "./utils.js";
import { reconcilePayments, allIncomeEntries, allExpenseEntries } from "./payments.js";
import GlobalStyle from "./GlobalStyle.jsx";
import Modal from "./components/Modal.jsx";
import LockScreen from "./components/LockScreen.jsx";
import Header from "./components/Header.jsx";
import BottomNav from "./components/BottomNav.jsx";
import MoreSheet from "./components/MoreSheet.jsx";
import Sidebar, { TopBar } from "./components/Sidebar.jsx";
import Dashboard from "./components/Dashboard.jsx";
import OrdersTab from "./components/OrdersTab.jsx";
import OrderModal from "./components/OrderModal.jsx";
import ReceiptModal from "./components/ReceiptModal.jsx";
import CustomersTab from "./components/CustomersTab.jsx";
import CustomerModal from "./components/CustomerModal.jsx";
import DueSoonModal from "./components/DueSoonModal.jsx";
import DebtModal from "./components/DebtModal.jsx";
import CustomerDetail from "./components/CustomerDetail.jsx";
import AccountsTab from "./components/AccountsTab.jsx";
import AccountModal from "./components/AccountModal.jsx";
import AccountDetail from "./components/AccountDetail.jsx";
import StockModal from "./components/StockModal.jsx";
import CodeSearchModal from "./components/CodeSearchModal.jsx";
import FeaturedModal from "./components/FeaturedModal.jsx";
import FinanceTab from "./components/FinanceTab.jsx";
import LedgerTab from "./components/LedgerTab.jsx";
import TxModal from "./components/TxModal.jsx";
import TrashModal from "./components/TrashModal.jsx";
import ReportsTab from "./components/ReportsTab.jsx";
import SettingsTab from "./components/SettingsTab.jsx";

const TITLES = {
  dashboard: "หน้าหลัก",
  orders: "ออเดอร์",
  customers: "ลูกค้า",
  accounts: "ไอดีเกม",
  finance: "การเงิน",
  ledger: "บันทึก",
  reports: "รายงาน",
  settings: "ตั้งค่า",
};

// ---------- ธีม navy แบบเดสก์ท็อป ----------
const NAVY_CSS = `
:root{
  --bg:#070b16;--bg-2:#0b1020;--card:#121829;--line:rgba(255,255,255,.07);
  --text:#eef2fb;--muted:#8b93b0;--yellow:#ffc93c;--green:#2fd39a;--red:#ff5c7a;--blue:#5b8cff;
}
html,body{background:#070b16;}
.pgs-root{background:#070b16 !important;color:var(--text);max-width:none !important;}
.pgs-root .pgs-panel{background:#070b16 !important;}

/* ---------- sidebar ---------- */
.pgs-side{
  position:fixed;top:0;left:0;bottom:0;width:268px;z-index:60;
  background:linear-gradient(180deg,#0b1020 0%,#080d1a 100%);
  border-right:1px solid var(--line);
  display:flex;flex-direction:column;padding:20px 16px 18px;
}
.pgs-side-brand{display:flex;align-items:center;gap:11px;padding:0 6px 18px;position:relative;}
.pgs-side-logo{width:40px;height:40px;border-radius:12px;object-fit:cover;background:rgba(255,255,255,.06);}
.pgs-side-logo-fallback{display:grid;place-items:center;font-size:20px;}
.pgs-side-brand-txt{min-width:0;}
.pgs-side-brand-name{font-size:14px;font-weight:700;letter-spacing:.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pgs-side-brand-sub{font-size:11px;color:var(--muted);margin-top:2px;}
.pgs-side-close{display:none;position:absolute;right:0;top:4px;width:32px;height:32px;border-radius:9px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--text);cursor:pointer;}
.pgs-side-nav{display:flex;flex-direction:column;gap:3px;}
.pgs-side-item{
  display:flex;align-items:center;gap:11px;width:100%;padding:10px 13px;
  border:none;border-radius:11px;background:transparent;color:var(--muted);
  font-size:13px;font-weight:600;font-family:inherit;cursor:pointer;text-align:left;
  transition:background .16s ease,color .16s ease;
}
.pgs-side-item:hover{background:rgba(255,255,255,.055);color:var(--text);}
.pgs-side-item.on{background:rgba(91,140,255,.15);color:#d3ddff;box-shadow:inset 3px 0 0 var(--blue);}
.pgs-side-badge{
  margin-left:auto;min-width:22px;height:20px;padding:0 6px;border-radius:99px;
  background:rgba(255,92,122,.16);color:var(--red);font-size:10.5px;font-weight:800;
  display:grid;place-items:center;
}
.pgs-side-sep{height:1px;background:var(--line);margin:14px 6px;}
.pgs-side-foot{margin-top:auto;padding:13px 14px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid var(--line);}
.pgs-side-foot-line{font-size:12px;font-weight:700;}
.pgs-side-foot-sub{font-size:10.5px;color:var(--muted);margin-top:3px;}

/* ---------- topbar ---------- */
.pgs-top{
  position:sticky;top:0;z-index:40;display:flex;align-items:center;justify-content:space-between;
  gap:16px;padding:18px 26px;background:rgba(7,11,22,.88);
  backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-bottom:1px solid var(--line);
}
.pgs-top-left{display:flex;align-items:center;gap:12px;}
.pgs-top-title{font-size:21px;font-weight:800;letter-spacing:-.3px;}
.pgs-top-sub{font-size:11.5px;color:var(--muted);margin-top:2px;}
.pgs-top-right{display:flex;align-items:center;gap:10px;}
.pgs-top-menu{display:none;width:38px;height:38px;border-radius:11px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--text);cursor:pointer;place-items:center;}
.pgs-top-btn{width:38px;height:38px;border-radius:11px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--text);cursor:pointer;display:grid;place-items:center;transition:background .16s ease;}
.pgs-top-btn:hover{background:rgba(255,255,255,.11);}
.pgs-top-avatar{width:38px;height:38px;border-radius:11px;object-fit:cover;background:rgba(255,255,255,.06);}
.pgs-top-avatar.fb{display:grid;place-items:center;font-size:18px;}
.pgs-month-nav{display:flex;align-items:center;gap:4px;background:rgba(255,255,255,.045);border:1px solid var(--line);border-radius:12px;padding:5px 5px 5px 10px;}
.pgs-month-nav span{font-size:12.5px;font-weight:600;min-width:108px;text-align:center;}
.pgs-month-nav button{width:28px;height:28px;border-radius:8px;border:none;background:rgba(255,255,255,.05);color:var(--text);cursor:pointer;display:grid;place-items:center;}
.pgs-month-nav button:hover{background:rgba(255,255,255,.13);}

/* ---------- เลย์เอาต์ ---------- */
.pgs-desk{min-height:100vh;}
.pgs-desk-main{margin-left:268px;min-height:100vh;}
.pgs-desk-body{padding:22px 26px 60px !important;max-width:1240px;}

/* ---------- กันล้นแนวนอน + ชดเชย sidebar ---------- */
html,body{overflow-x:hidden !important;max-width:100%;}
.pgs-root{overflow-x:clip !important;}
@media (min-width:980px){
  .pgs-root{align-items:stretch !important;}
  .pgs-desk{width:100% !important;max-width:none !important;margin:0 !important;padding:0 !important;overflow-x:hidden;}
  .pgs-desk-main{
    margin-left:268px !important;
    width:calc(100vw - 268px) !important;
    max-width:calc(100vw - 268px) !important;
    overflow-x:hidden !important;
  }
  .pgs-desk-body{padding-left:26px !important;padding-right:26px !important;max-width:100% !important;overflow-x:hidden !important;}
  .pgs-desk-body>*{max-width:100% !important;}
  .pgs-desk-body .pgs-card,.pgs-desk-body .dk-panel,.pgs-desk-body .dk-tbl{max-width:100% !important;}
  .pgs-desk-body table,.pgs-desk-body img{max-width:100%;}
}

/* ---------- การ์ด ---------- */
.pgs-root .pgs-card{
  border-radius:16px;border:1px solid var(--line);background:#121829;
  box-shadow:0 10px 28px rgba(0,0,0,.34);color:var(--text);
}
.pgs-root .pgs-statcard{
  border-radius:14px;border:1px solid var(--line);background:#121829;
  box-shadow:0 6px 18px rgba(0,0,0,.28);color:var(--text);
}
.pgs-root .pgs-scroll{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.14) transparent;}
.pgs-root .pgs-scroll::-webkit-scrollbar{width:7px;height:7px;}
.pgs-root .pgs-scroll::-webkit-scrollbar-thumb{background:rgba(255,255,255,.13);border-radius:99px;}
.pgs-root .pgs-sectiontitle{color:var(--muted);font-weight:700;}
.pgs-root .pgs-btn{border-radius:11px;font-weight:700;}
.pgs-root .pgs-btn-primary{background:linear-gradient(135deg,#ffd76a,#f5a623);color:#1a1405;box-shadow:0 8px 20px rgba(255,201,60,.24);}
.pgs-root .pgs-btn-outline{background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--text);}
.pgs-root .pgs-btn-danger{background:linear-gradient(135deg,#ff8da3,#ff4d6d);color:#fff;border:none;}
.pgs-root .pgs-chip{border-radius:999px;background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--muted);}
.pgs-root .pgs-chip.active{background:linear-gradient(135deg,#ffd76a,#f5a623);color:#1a1405;border-color:transparent;}
.pgs-root .pgs-input,.pgs-root .pgs-select,.pgs-root input,.pgs-root select,.pgs-root textarea{
  background:rgba(255,255,255,.045);border:1px solid var(--line);color:var(--text);border-radius:11px;
}
.pgs-root input:focus,.pgs-root select:focus,.pgs-root textarea:focus{
  border-color:rgba(255,201,60,.5);background:rgba(255,255,255,.07);box-shadow:0 0 0 3px rgba(255,201,60,.1);
}
.pgs-root .pgs-label{color:var(--muted);}

/* ---------- ส่วนประกอบหน้าเดสก์ ---------- */
.dk-hero{
  position:relative;overflow:hidden;border-radius:18px;padding:22px;
  border:1px solid rgba(255,255,255,.1);
  background:linear-gradient(140deg,rgba(255,201,60,.14) 0%,rgba(91,140,255,.13) 48%,rgba(47,211,154,.13) 100%);
  box-shadow:0 16px 40px rgba(0,0,0,.42);
}
.dk-hero::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,rgba(255,255,255,.08),transparent 45%);pointer-events:none;}
.dk-hero>*{position:relative;z-index:1;}
.dk-label{font-size:11px;color:rgba(255,255,255,.6);letter-spacing:.4px;}
.dk-num{
  font-family:'Inter',system-ui,sans-serif;font-weight:800;font-size:40px;line-height:1.05;letter-spacing:-1.6px;
  background:linear-gradient(120deg,#ffffff 0%,#b9ffe1 50%,#6ff0c0 100%);
  -webkit-background-clip:text;background-clip:text;color:transparent;
}
.dk-num.neg{background:linear-gradient(120deg,#ffd8e0,#ff7d95 55%,#ff4d6d 100%);-webkit-background-clip:text;background-clip:text;}
.dk-mini{background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.08);border-radius:13px;padding:10px 12px;}
.dk-mini .k{font-size:10px;color:rgba(255,255,255,.55);}
.dk-mini .v{font-family:'Inter',system-ui,sans-serif;font-weight:800;font-size:15px;margin-top:2px;}

.dk-grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;}
.dk-grid2{display:grid;grid-template-columns:1.25fr .75fr;gap:16px;align-items:start;}
.dk-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;}
.dk-kpi{border-radius:16px;padding:15px;border:1px solid var(--line);background:#121829;box-shadow:0 8px 22px rgba(0,0,0,.3);transition:transform .18s ease,border-color .18s ease;}
.dk-kpi:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.16);}
.dk-kpi-ico{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;margin-bottom:10px;}
.dk-kpi-k{font-size:11px;color:var(--muted);}
.dk-kpi-v{font-family:'Inter',system-ui,sans-serif;font-weight:800;font-size:21px;margin-top:3px;letter-spacing:-.6px;}
.dk-kpi-d{font-size:10.5px;font-weight:700;margin-top:6px;display:inline-flex;align-items:center;gap:3px;}

.dk-panel{border-radius:16px;border:1px solid var(--line);background:#121829;box-shadow:0 10px 28px rgba(0,0,0,.32);padding:16px;}
.dk-panel-h{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px;}
.dk-panel-t{font-size:13.5px;font-weight:700;}
.dk-panel-s{font-size:11px;color:var(--muted);margin-top:2px;}

.dk-seg{display:inline-flex;gap:4px;padding:4px;background:rgba(255,255,255,.045);border:1px solid var(--line);border-radius:12px;}
.dk-seg button{
  padding:7px 15px;border:none;border-radius:9px;background:transparent;color:var(--muted);
  font-size:12px;font-weight:700;font-family:inherit;cursor:pointer;transition:all .18s ease;
}
.dk-seg button:hover{color:var(--text);}
.dk-seg button.on{background:linear-gradient(135deg,#ffd76a,#f5a623);color:#1a1405;box-shadow:0 5px 14px rgba(255,201,60,.26);}

.dk-alert{
  display:flex;align-items:center;gap:12px;width:100%;text-align:left;cursor:pointer;font-family:inherit;
  padding:14px;border-radius:16px;border:1px solid rgba(255,201,60,.26);
  background:linear-gradient(120deg,rgba(255,201,60,.11),rgba(255,201,60,.02));color:var(--text);
  transition:transform .16s ease,box-shadow .18s ease;
}
.dk-alert:hover{transform:translateY(-2px);box-shadow:0 12px 26px rgba(0,0,0,.4);}
.dk-alert.danger{border-color:rgba(255,92,122,.28);background:linear-gradient(120deg,rgba(255,92,122,.11),rgba(255,92,122,.02));}

.dk-list{display:flex;flex-direction:column;gap:2px;}
.dk-li{display:flex;align-items:center;gap:11px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.05);}
.dk-li:last-child{border-bottom:none;}
.dk-li-ico{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;flex:none;font-size:16px;}
.dk-rank{width:22px;height:22px;border-radius:7px;display:grid;place-items:center;font-size:10.5px;font-weight:800;flex:none;}

.dk-tbl{border-radius:14px;border:1px solid var(--line);overflow:hidden;}
.dk-tr{display:flex;align-items:center;padding:11px 14px;font-size:12px;border-bottom:1px solid rgba(255,255,255,.05);}
.dk-tr:last-child{border-bottom:none;}
.dk-tr:nth-child(even){background:rgba(255,255,255,.017);}
.dk-th{font-size:10px;color:var(--muted);font-weight:600;background:rgba(255,255,255,.03);border-bottom:1px solid rgba(255,255,255,.1);}

/* ---------- ออเดอร์: 2 คอลัมน์ ---------- */
.dk-orders{display:grid;grid-template-columns:270px 1fr;gap:18px;align-items:start;}
.dk-orders-side{position:sticky;top:96px;}
.dk-filters{display:flex;flex-wrap:wrap;gap:6px;}

/* ---------- สมุดรายรับรายจ่าย ---------- */
.dk-tiles{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;}
.dk-tile{
  display:flex;align-items:center;gap:9px;padding:11px 12px;border-radius:14px;
  border:1px solid var(--line);background:#121829;color:var(--text);cursor:pointer;
  font-family:inherit;font-size:12px;font-weight:600;text-align:left;
  transition:transform .16s ease,border-color .16s ease,background .16s ease;
}
.dk-tile:hover{transform:translateY(-2px);border-color:rgba(255,255,255,.18);}
.dk-tile.on{border-color:rgba(255,201,60,.5);background:rgba(255,201,60,.1);}
.dk-tile-ico{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;background:rgba(255,255,255,.06);font-size:15px;flex:none;}
.dk-tile-add{border-style:dashed;color:var(--muted);justify-content:center;}

.dk-big{
  border-radius:18px;border:1px solid var(--line);background:#121829;padding:20px;
  box-shadow:0 12px 34px rgba(0,0,0,.34);
}
.dk-big-k{font-size:11.5px;color:var(--muted);}
.dk-big-v{font-family:'Inter',system-ui,sans-serif;font-weight:800;font-size:34px;letter-spacing:-1.4px;margin-top:4px;}
.dk-big-v.out{color:var(--red);}
.dk-big-v.in{color:var(--green);}

.dk-amount{font-family:'Inter',system-ui,sans-serif;font-weight:800;font-variant-numeric:tabular-nums;}

/* ---------- ปุ่มลอยมือถือ ---------- */
.pgs-fab{
  position:fixed;right:16px;bottom:92px;z-index:45;
  display:none;align-items:center;gap:7px;padding:11px 16px;border-radius:999px;
  background:linear-gradient(135deg,#ffd76a,#f5a623);color:#1a1405;border:none;
  font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer;
  box-shadow:0 10px 26px rgba(255,201,60,.32);
}

/* ---------- จอกว้าง: เต็มความกว้าง + ซ่อนปุ่มย้อนกลับ ---------- */
@media (min-width:980px){
  .pgs-desk-body .pgs-panel{
    position:static !important;inset:auto !important;max-width:none !important;
    width:100% !important;margin:0 !important;background:transparent !important;
  }
  .pgs-desk-body button:has(> svg.lucide-arrow-left),
  .pgs-desk-body button:has(> svg.lucide-chevron-left){display:none !important;}
}

/* ---------- มือถือ ---------- */
@media (max-width:979px){
  .pgs-desk-main{margin-left:0;}
  .pgs-top{padding:14px 16px;}
  .pgs-top-title{font-size:18px;}
  .pgs-month-nav{display:none;}
  .pgs-top-menu{display:grid;}
  .pgs-side{transform:translateX(-100%);transition:transform .25s cubic-bezier(.22,1,.36,1);box-shadow:0 0 60px rgba(0,0,0,.6);}
  .pgs-side.open{transform:translateX(0);}
  .pgs-side-close{display:grid;place-items:center;}
  .dk-grid4{grid-template-columns:repeat(2,1fr);}
  .dk-grid2{grid-template-columns:1fr;}
  .dk-grid3{grid-template-columns:1fr;}
  .dk-orders{grid-template-columns:1fr;}
  .dk-orders-side{position:static;}
  .dk-tiles{grid-template-columns:repeat(3,1fr);}
  .dk-num{font-size:32px;}
  .pgs-fab{display:flex;}
}
`;

function shiftMonthKey(key, delta) {
  const [y, m] = String(key || "2000-01").split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function App() {
  const [data, setData] = useState(emptyData());
  const [loaded, setLoaded] = useState(false);
  const [tab, setTab] = useState("dashboard");
  const [moreOpen, setMoreOpen] = useState(false);
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState(null);
  const [detail, setDetail] = useState(null);
  const [ordersInitialFilter, setOrdersInitialFilter] = useState("all");
  const navigateTab = (t) => {
    if (t === "orders") setOrdersInitialFilter("all");
    setTab(t);
  };
  const [unlocked, setUnlocked] = useState(false);
  const [showBackupPrompt, setShowBackupPrompt] = useState(false);
  const [googleSyncing, setGoogleSyncing] = useState(false);
  const [googleStatus, setGoogleStatus] = useState("");
  const [isDesk, setIsDesk] = useState(false);
  const [sideOpen, setSideOpen] = useState(false);
  const [monthKey, setMonthKey] = useState(() => todayStr().slice(0, 7));
  const saveTimer = useRef(null);
  const backupPromptedRef = useRef(false);
  const notifAskedRef = useRef(false);
  const autoSyncTimer = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 980px)");
    const on = (e) => setIsDesk(e.matches);
    setIsDesk(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  // ---- load ----
  useEffect(() => {
    (async () => {
      try {
        await migrateFromLocalStorage(STORAGE_KEY);
        const res = await storage.get(STORAGE_KEY);
        if (res && res.value) {
          const parsed = JSON.parse(res.value);
          setData(migrateData(parsed));
        }
      } catch (e) {
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // ---- save (debounced) ----
  useEffect(() => {
    if (!loaded) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await storage.set(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        console.error("save failed", e);
      }
    }, 400);
    return () => clearTimeout(saveTimer.current);
  }, [data, loaded]);

  // ---- auto-sync to Google Sheets/Drive (debounced) ----
  useEffect(() => {
    if (!loaded) return;
    if (data.settings.pin && !unlocked) return;
    const g = data.settings.google;
    if (!g.spreadsheetId || !g.folderId || !g.autoSync) return;
    if (autoSyncTimer.current) clearTimeout(autoSyncTimer.current);
    autoSyncTimer.current = setTimeout(() => {
      if (!googleSyncing) runSync();
    }, 45000);
    return () => clearTimeout(autoSyncTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, loaded, unlocked]);

  // ---- keep favicon / home-screen icon in sync ----
  useEffect(() => {
    if (!loaded) return;
    applyAppIcon(data.settings.logoDataUrl, data.settings.shopName);
  }, [loaded, data.settings.logoDataUrl, data.settings.shopName]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  }, []);

  // ---------- derived ----------
  const stats = useMemo(() => {
    const orders = data.orders.filter(o => !o.cancelled);
    const today = todayStr();
    const month = today.slice(0, 7);
    const year = today.slice(0, 4);

    const incomeEntries = allIncomeEntries(data);
    const expenseEntries = allExpenseEntries(data);

    const sumBy = (arr, prefix) => arr.filter(e => e.date && e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0);

    const incomeToday = sumBy(incomeEntries, today);
    const incomeMonth = sumBy(incomeEntries, month);
    const incomeYear = sumBy(incomeEntries, year);
    const expenseToday = sumBy(expenseEntries, today);
    const expenseMonth = sumBy(expenseEntries, month);
    const expenseYear = sumBy(expenseEntries, year);

    const totalInvestment = data.investmentHistory.reduce((s, h) => s + (Number(h.amount) || 0), 0)
      + data.manualTx.filter(t => t.type === "expense" && t.accountId).reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const investByAccount = {};
    data.investmentHistory.forEach(h => { investByAccount[h.accountId] = (investByAccount[h.accountId] || 0) + (Number(h.amount) || 0); });
    data.manualTx.filter(t => t.type === "expense" && t.accountId).forEach(t => { investByAccount[t.accountId] = (investByAccount[t.accountId] || 0) + (Number(t.amount) || 0); });

    const pendingPayment = orders.filter(o => o.paymentStatus === "pending" || o.paymentStatus === "partial").length;
    const totalDue = orders.reduce((s, o) => s + orderBalance(o), 0);
    const pendingTrade = orders.filter(o => o.type === "sell_pokemon" && o.tradeStatus === "waiting").length;
    const threeHearts = orders.filter(o => o.type === "sell_pokemon" && o.tradeStatus === "three_hearts").length;
    const cancelledCount = data.orders.filter(o => o.cancelled).length;

    let lowStockCount = 0;
    const lowStockItems = [];
    data.gameAccounts.forEach(a => {
      (a.stock || []).forEach(s => {
        const th = s.lowStockThreshold ?? 2;
        if (clamp0(s.quantity) <= th) { lowStockCount++; lowStockItems.push({ accountId: a.id, accountName: a.name, ...s }); }
      });
    });

    const dueSoonItems = [];
    orders.forEach(o => {
      if (o.appointmentDate && o.tradeStatus !== "traded") {
        const remain = daysBetween(today, o.appointmentDate);
        if (remain <= 7) dueSoonItems.push({ orderId: o.id, customerId: o.customerId, date: o.appointmentDate, remain, kind: "appointment" });
      }
      if (o.farmDate && o.hireStatus !== "done") {
        const remain = daysBetween(today, o.farmDate);
        if (remain <= 7) dueSoonItems.push({ orderId: o.id, customerId: o.customerId, date: o.farmDate, remain, kind: "farm" });
      }
      if (o.hireStatus !== "done") {
        (o.rounds || []).forEach(r => {
          if (!r.done && r.date) {
            const remain = daysBetween(today, r.date);
            if (remain <= 7) dueSoonItems.push({ orderId: o.id, customerId: o.customerId, date: r.date, remain, kind: "round" });
          }
        });
      }
    });
    dueSoonItems.sort((a, b) => a.remain - b.remain);

    return {
      incomeToday, incomeMonth, incomeYear, expenseToday, expenseMonth, expenseYear,
      profitToday: incomeToday - expenseToday, profitMonth: incomeMonth - expenseMonth, profitYear: incomeYear - expenseYear,
      totalInvestment, investByAccount, pendingPayment, totalDue, pendingTrade, threeHearts, cancelledCount,
      totalOrders: orders.length, incomeEntries, expenseEntries, lowStockCount, lowStockItems,
      dueSoonCount: dueSoonItems.length, dueSoonItems,
    };
  }, [data]);

  const custName = (id) => data.customers.find(c => c.id === id)?.name || "-";
  const accName = (id) => data.gameAccounts.find(a => a.id === id)?.name || "-";

  // ---- prominent backup reminder ----
  useEffect(() => {
    if (!loaded) return;
    if (data.settings.pin && !unlocked) return;
    if (backupPromptedRef.current) return;
    backupPromptedRef.current = true;
    const days = data.settings.lastBackupAt ? daysBetween(data.settings.lastBackupAt, new Date().toISOString()) : null;
    const needs = days === null ? (data.orders.length + data.customers.length > 0) : days >= 1;
    if (needs) setShowBackupPrompt(true);
  }, [loaded, unlocked, data.settings.pin]);

  // ---- ask for notification permission once ----
  useEffect(() => {
    if (!loaded) return;
    if (data.settings.pin && !unlocked) return;
    if (notifAskedRef.current) return;
    if (typeof Notification === "undefined") return;
    notifAskedRef.current = true;
    if (Notification.permission === "default") Notification.requestPermission();
  }, [loaded, unlocked, data.settings.pin]);

  // ---- notify before a round/appointment/3-hearts comes due ----
  useEffect(() => {
    if (!loaded) return;
    if (data.settings.pin && !unlocked) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const dueNow = stats.dueSoonItems.filter(it => it.remain <= 1 && it.remain >= 0);
    if (dueNow.length === 0) return;
    const notifiedKey = "pgs-notified-" + todayStr();
    let notifiedIds = [];
    try { notifiedIds = JSON.parse(window.localStorage.getItem(notifiedKey) || "[]"); } catch { notifiedIds = []; }
    const toNotify = dueNow.filter(it => !notifiedIds.includes(`${it.orderId}-${it.kind}-${it.date}`));
    if (toNotify.length === 0) return;
    toNotify.forEach(it => {
      const label = it.kind === "round" ? "รอบตี" : "นัดหมาย/ทำ 3 ใจ";
      const name = custName(it.customerId);
      const body = it.remain === 0 ? `${label} ของ ${name} ถึงกำหนดวันนี้` : `${label} ของ ${name} ถึงกำหนดพรุ่งนี้`;
      try { new Notification(data.settings.shopName || "Pokémon GO Shop", { body, tag: `${it.orderId}-${it.kind}` }); } catch { }
    });
    try { window.localStorage.setItem(notifiedKey, JSON.stringify([...notifiedIds, ...toNotify.map(it => `${it.orderId}-${it.kind}-${it.date}`)])); } catch { }
  }, [loaded, unlocked, data.settings.pin, stats.dueSoonItems]);

  // ---- register service worker ----
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => { });
    }
  }, []);

  // ---- auto-purge trash older than 30 days ----
  useEffect(() => {
    if (!loaded) return;
    setData(d => {
      if (!d.trash || !d.trash.length) return d;
      const cutoff = Date.now() - 30 * 86400000;
      const kept = d.trash.filter(t => new Date(t.deletedAt).getTime() > cutoff);
      if (kept.length === d.trash.length) return d;
      return { ...d, trash: kept };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  // ---------- CRUD ----------
  function saveCustomer(item) {
    setData(d => {
      const exists = d.customers.some(c => c.id === item.id);
      return { ...d, customers: exists ? d.customers.map(c => c.id === item.id ? item : c) : [...d.customers, item] };
    });
    showToast(item._isNew ? "เพิ่มลูกค้าแล้ว" : "บันทึกแล้ว");
  }
  function deleteCustomer(id) {
    setData(d => {
      const item = d.customers.find(c => c.id === id);
      if (!item) return d;
      return { ...d, customers: d.customers.filter(c => c.id !== id), trash: pushTrash(d.trash, "customer", item) };
    });
    showToast("ย้ายลูกค้าไปถังขยะแล้ว (กู้คืนได้ในตั้งค่า)");
  }
  function saveAccount(item) {
    setData(d => {
      const exists = d.gameAccounts.some(a => a.id === item.id);
      return { ...d, gameAccounts: exists ? d.gameAccounts.map(a => a.id === item.id ? item : a) : [...d.gameAccounts, item] };
    });
    showToast("บันทึกไอดีแล้ว");
  }
  function deleteAccount(id) {
    setData(d => {
      const item = d.gameAccounts.find(a => a.id === id);
      if (!item) return d;
      return { ...d, gameAccounts: d.gameAccounts.filter(a => a.id !== id), trash: pushTrash(d.trash, "account", item) };
    });
    showToast("ย้ายไอดีไปถังขยะแล้ว (กู้คืนได้ในตั้งค่า)");
  }
  function moveAccount(id, direction) {
    setData(d => {
      const idx = d.gameAccounts.findIndex(a => a.id === id);
      const newIdx = idx + direction;
      if (idx === -1 || newIdx < 0 || newIdx >= d.gameAccounts.length) return d;
      const arr = [...d.gameAccounts];
      [arr[idx], arr[newIdx]] = [arr[newIdx], arr[idx]];
      return { ...d, gameAccounts: arr };
    });
  }
  function saveOrder(item, isNew) {
    setData(d => {
      let counters = d.counters;
      let orders;
      let gameAccounts = d.gameAccounts;
      let stockMovements = d.stockMovements;
      if (item.type === "sell_pokemon" && item.stockItemId && Number(item.unitPrice) > 0) {
        gameAccounts = updateStockPrice(gameAccounts, item.sourceAccountId, item.stockItemId, item.unitPrice);
      }
      const logMove = (accountId, stockItemId, delta, reason) => {
        if (!accountId || !stockItemId || !delta) return;
        const acc = gameAccounts.find(a => a.id === accountId);
        const stockItem = acc?.stock?.find(s => s.id === stockItemId);
        stockMovements = pushStockMovement(stockMovements, {
          accountId, accountName: acc?.name || "", stockItemId, pokemonName: stockItem?.name || item.pokemonName || "",
          delta, resultQty: stockItem ? stockItem.quantity : null, reason, refOrderCode: item.code || item.id,
        });
      };
      if (isNew) {
        const n = (d.counters.order || 0) + 1;
        counters = { ...d.counters, order: n };
        item.code = orderCodeFromCounter(n);
        item = reconcilePayments(null, item);
        orders = [item, ...d.orders];
        if (!item.cancelled && item.type === "sell_pokemon" && item.stockItemId) {
          const delta = -clamp0(item.quantity);
          gameAccounts = adjustStock(gameAccounts, item.sourceAccountId, item.stockItemId, delta);
          logMove(item.sourceAccountId, item.stockItemId, delta, "ขายออเดอร์ใหม่");
        }
      } else {
        const old = d.orders.find(o => o.id === item.id);
        item = reconcilePayments(old, item);
        orders = d.orders.map(o => o.id === item.id ? item : o);
        if (old && !old.cancelled && !item.cancelled) {
          if (old.type === "sell_pokemon" && old.stockItemId) {
            const delta = clamp0(old.quantity);
            gameAccounts = adjustStock(gameAccounts, old.sourceAccountId, old.stockItemId, delta);
            logMove(old.sourceAccountId, old.stockItemId, delta, "แก้ไขออเดอร์ (คืนสต๊อกเดิม)");
          }
          if (item.type === "sell_pokemon" && item.stockItemId) {
            const delta = -clamp0(item.quantity);
            gameAccounts = adjustStock(gameAccounts, item.sourceAccountId, item.stockItemId, delta);
            logMove(item.sourceAccountId, item.stockItemId, delta, "แก้ไขออเดอร์ (ตัดสต๊อกใหม่)");
          }
        }
      }
      return { ...d, orders, counters, gameAccounts, stockMovements };
    });
    showToast(isNew ? "สร้างออเดอร์แล้ว" : "บันทึกออเดอร์แล้ว");
  }
  function quickComplete(order) {
    const price = Number(order.price) || 0;
    saveOrder({ ...order, paymentStatus: "paid", paidAmount: price, paidDate: new Date().toISOString() }, false);
  }
  function quickUseHire(order, delta) {
    const total = clamp0(order.hireTotal);
    const nextUsed = clamp0((clamp0(order.hireUsed) || 0) + delta);
    const capped = total > 0 ? Math.min(nextUsed, total) : nextUsed;
    saveOrder({ ...order, hireUsed: capped }, false);
  }
  function quickSetTradeStatus(id, status) {
    setData(d => ({ ...d, orders: d.orders.map(o => o.id === id ? { ...o, tradeStatus: status } : o) }));
    showToast(TRADE_STATUS[status] ? `อัปเดตเป็น "${TRADE_STATUS[status].label}"` : "อัปเดตสถานะเทรดแล้ว");
  }
  function quickSetHireStatus(id, status) {
    setData(d => ({ ...d, orders: d.orders.map(o => o.id === id ? { ...o, hireStatus: status } : o) }));
    showToast(HIRE_STATUS[status] ? `อัปเดตเป็น "${HIRE_STATUS[status].label}"` : "อัปเดตสถานะแล้ว");
  }
  function cancelOrder(id, reason) {
    setData(d => {
      const order = d.orders.find(o => o.id === id);
      if (!order || order.cancelled) return d;
      let gameAccounts = d.gameAccounts;
      let stockMovements = d.stockMovements;
      if (order.type === "sell_pokemon" && order.stockItemId) {
        const delta = clamp0(order.quantity);
        gameAccounts = adjustStock(gameAccounts, order.sourceAccountId, order.stockItemId, delta);
        const acc = gameAccounts.find(a => a.id === order.sourceAccountId);
        const stockItem = acc?.stock?.find(s => s.id === order.stockItemId);
        stockMovements = pushStockMovement(d.stockMovements, {
          accountId: order.sourceAccountId, accountName: acc?.name || "", stockItemId: order.stockItemId,
          pokemonName: order.pokemonName || "", delta, resultQty: stockItem ? stockItem.quantity : null,
          reason: "ยกเลิกออเดอร์ (คืนสต๊อก)", refOrderCode: order.code,
        });
      }
      const historyEntry = { id: genId(), date: new Date().toISOString(), reason: (reason || "").trim() || "ไม่ระบุเหตุผล" };
      const orders = d.orders.map(o => o.id === id ? {
        ...o, cancelled: true, cancelledAt: new Date().toISOString(),
        cancelHistory: [historyEntry, ...(o.cancelHistory || [])],
      } : o);
      return { ...d, orders, gameAccounts, stockMovements };
    });
    showToast("ยกเลิกออเดอร์แล้ว");
  }
  function promptCancelOrder(id) {
    const reason = window.prompt("ยกเลิกออเดอร์นี้เพราะอะไร?");
    if (reason === null) return;
    cancelOrder(id, reason);
  }
  function restoreOrder(id) {
    setData(d => {
      const order = d.orders.find(o => o.id === id);
      if (!order || !order.cancelled) return d;
      let gameAccounts = d.gameAccounts;
      let stockMovements = d.stockMovements;
      if (order.type === "sell_pokemon" && order.stockItemId) {
        const delta = -clamp0(order.quantity);
        gameAccounts = adjustStock(gameAccounts, order.sourceAccountId, order.stockItemId, delta);
        const acc = gameAccounts.find(a => a.id === order.sourceAccountId);
        const stockItem = acc?.stock?.find(s => s.id === order.stockItemId);
        stockMovements = pushStockMovement(d.stockMovements, {
          accountId: order.sourceAccountId, accountName: acc?.name || "", stockItemId: order.stockItemId,
          pokemonName: order.pokemonName || "", delta, resultQty: stockItem ? stockItem.quantity : null,
          reason: "กู้คืนออเดอร์ (ตัดสต๊อกใหม่)", refOrderCode: order.code,
        });
      }
      const orders = d.orders.map(o => o.id === id ? { ...o, cancelled: false, cancelledAt: null } : o);
      return { ...d, orders, gameAccounts, stockMovements };
    });
    showToast("กู้คืนออเดอร์แล้ว");
  }
  function deleteOrder(id) {
    setData(d => {
      const order = d.orders.find(o => o.id === id);
      if (!order) return d;
      let gameAccounts = d.gameAccounts;
      let stockMovements = d.stockMovements;
      if (!order.cancelled && order.type === "sell_pokemon" && order.stockItemId) {
        const delta = clamp0(order.quantity);
        gameAccounts = adjustStock(gameAccounts, order.sourceAccountId, order.stockItemId, delta);
        const acc = gameAccounts.find(a => a.id === order.sourceAccountId);
        const stockItem = acc?.stock?.find(s => s.id === order.stockItemId);
        stockMovements = pushStockMovement(d.stockMovements, {
          accountId: order.sourceAccountId, accountName: acc?.name || "", stockItemId: order.stockItemId,
          pokemonName: order.pokemonName || "", delta, resultQty: stockItem ? stockItem.quantity : null,
          reason: "ลบออเดอร์ (คืนสต๊อก)", refOrderCode: order.code,
        });
      }
      return {
        ...d, orders: d.orders.filter(o => o.id !== id), gameAccounts, stockMovements,
        trash: pushTrash(d.trash, "order", order),
      };
    });
    showToast("ย้ายออเดอร์ไปถังขยะแล้ว (กู้คืนได้ในตั้งค่า)");
  }
  function saveStock(accountId, item) {
    setData(d => {
      const acc = d.gameAccounts.find(a => a.id === accountId);
      const existing = acc?.stock?.find(s => s.id === item.id);
      let stockMovements = d.stockMovements;
      const newQty = clamp0(item.quantity);
      if (!existing) {
        if (newQty > 0) {
          stockMovements = pushStockMovement(stockMovements, {
            accountId, accountName: acc?.name || "", stockItemId: item.id, pokemonName: item.name || "",
            delta: newQty, resultQty: newQty, reason: "เพิ่มสต๊อกใหม่",
          });
        }
      } else {
        const delta = newQty - clamp0(existing.quantity);
        if (delta !== 0) {
          stockMovements = pushStockMovement(stockMovements, {
            accountId, accountName: acc?.name || "", stockItemId: item.id, pokemonName: item.name || "",
            delta, resultQty: newQty, reason: "แก้ไขจำนวนสต๊อกด้วยมือ",
          });
        }
      }
      const variantKey = (item.variants && item.variants[0]) || "normal";
      const { code, productCodes, counters } = ensureProductCode(d, item.name, variantKey);
      const itemWithCode = { ...item, productCode: code };
      return {
        ...d,
        gameAccounts: d.gameAccounts.map(a => {
          if (a.id !== accountId) return a;
          const stock = a.stock || [];
          const exists = stock.some(s => s.id === item.id);
          return { ...a, stock: exists ? stock.map(s => s.id === item.id ? itemWithCode : s) : [itemWithCode, ...stock] };
        }),
        stockMovements,
        productCodes,
        counters,
      };
    });
    showToast("บันทึกสต๊อกแล้ว");
  }
  function deleteStock(accountId, stockId) {
    setData(d => {
      const acc = d.gameAccounts.find(a => a.id === accountId);
      const item = acc?.stock?.find(s => s.id === stockId);
      if (!acc || !item) return d;
      const stockMovements = pushStockMovement(d.stockMovements, {
        accountId, accountName: acc.name || "", stockItemId: stockId, pokemonName: item.name || "",
        delta: -clamp0(item.quantity), resultQty: 0, reason: "ลบสต๊อก",
      });
      return {
        ...d,
        gameAccounts: d.gameAccounts.map(a => a.id === accountId ? { ...a, stock: (a.stock || []).filter(s => s.id !== stockId) } : a),
        trash: pushTrash(d.trash, "stock", item, { accountId, accountName: acc.name || "" }),
        stockMovements,
      };
    });
    showToast("ย้ายสต๊อกไปถังขยะแล้ว (กู้คืนได้ในตั้งค่า)");
  }
  function toggleFeaturedStock(productCode) {
    if (!productCode) return;
    setData(d => ({ ...d, productCodes: toggleFeatured(d.productCodes, productCode) }));
  }
  function reorderFeatured(orderedCodes) {
    setData(d => ({ ...d, productCodes: applyFeaturedOrder(d.productCodes, orderedCodes) }));
  }
  function restoreFromTrash(trashId) {
    setData(d => {
      const entry = d.trash.find(t => t.id === trashId);
      if (!entry) return d;
      const trash = d.trash.filter(t => t.id !== trashId);
      if (entry.type === "customer") {
        return { ...d, customers: [entry.payload, ...d.customers], trash };
      }
      if (entry.type === "account") {
        return { ...d, gameAccounts: [entry.payload, ...d.gameAccounts], trash };
      }
      if (entry.type === "stock") {
        const accountId = entry.meta?.accountId;
        const accExists = d.gameAccounts.some(a => a.id === accountId);
        if (!accExists) return d;
        const item = entry.payload;
        const stockMovements = pushStockMovement(d.stockMovements, {
          accountId, accountName: entry.meta?.accountName || "", stockItemId: item.id, pokemonName: item.name || "",
          delta: clamp0(item.quantity), resultQty: clamp0(item.quantity), reason: "กู้คืนจากถังขยะ",
        });
        return {
          ...d,
          gameAccounts: d.gameAccounts.map(a => a.id === accountId ? { ...a, stock: [item, ...(a.stock || [])] } : a),
          trash, stockMovements,
        };
      }
      if (entry.type === "order") {
        const order = entry.payload;
        let gameAccounts = d.gameAccounts;
        let stockMovements = d.stockMovements;
        if (!order.cancelled && order.type === "sell_pokemon" && order.stockItemId) {
          const acc = gameAccounts.find(a => a.id === order.sourceAccountId);
          const stockItem = acc?.stock?.find(s => s.id === order.stockItemId);
          if (stockItem) {
            const delta = -clamp0(order.quantity);
            gameAccounts = adjustStock(gameAccounts, order.sourceAccountId, order.stockItemId, delta);
            const newQty = clamp0(stockItem.quantity) + delta;
            stockMovements = pushStockMovement(d.stockMovements, {
              accountId: order.sourceAccountId, accountName: acc?.name || "", stockItemId: order.stockItemId,
              pokemonName: order.pokemonName || "", delta, resultQty: clamp0(newQty), reason: "กู้คืนออเดอร์จากถังขยะ (ตัดสต๊อกใหม่)", refOrderCode: order.code,
            });
          }
        }
        return { ...d, orders: [order, ...d.orders], gameAccounts, stockMovements, trash };
      }
      return d;
    });
    showToast("กู้คืนแล้ว");
  }
  function purgeTrash(trashId) {
    setData(d => ({ ...d, trash: d.trash.filter(t => t.id !== trashId) }));
    showToast("ลบถาวรแล้ว ไม่สามารถกู้คืนได้อีก");
  }
  function saveInvestment(item) {
    setData(d => ({ ...d, investmentHistory: [item, ...d.investmentHistory] }));
    showToast("บันทึกรายการลงทุนแล้ว");
  }
  function deleteInvestment(id) {
    setData(d => ({ ...d, investmentHistory: d.investmentHistory.filter(h => h.id !== id) }));
  }
  function saveManualTx(item) {
    setData(d => ({ ...d, manualTx: [item, ...d.manualTx] }));
    showToast("บันทึกรายการแล้ว");
  }
  function deleteManualTx(id) {
    setData(d => ({ ...d, manualTx: d.manualTx.filter(t => t.id !== id) }));
  }

  // ---------- export ----------
  function exportBackup() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `pgs-backup-${todayStr()}.json`; a.click();
    URL.revokeObjectURL(url);
    setData(d => ({ ...d, settings: { ...d.settings, lastBackupAt: new Date().toISOString() } }));
    showToast("ดาวน์โหลด Backup แล้ว");
  }
  function restoreBackup(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        setData(migrateData(parsed));
        showToast("กู้คืนข้อมูลสำเร็จ");
      } catch { showToast("ไฟล์ไม่ถูกต้อง"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  // ---------- Google Sheets + Drive sync ----------
  async function connectGoogle(clientId) {
    setGoogleSyncing(true);
    setGoogleStatus("กำลังเชื่อมต่อ Google...");
    try {
      const token = await requestAccessToken(clientId, { interactive: true });
      const profile = await fetchGoogleProfile(token);
      setGoogleStatus("กำลังสร้าง Sheet และโฟลเดอร์...");
      const spreadsheetId = await ensureSpreadsheet(token, data.settings.google.spreadsheetId, data.settings.shopName);
      const folderId = await ensureDriveFolder(token, data.settings.google.folderId, data.settings.shopName);
      setData(d => ({ ...d, settings: { ...d.settings, google: { ...d.settings.google, clientId, email: profile?.email || "", spreadsheetId, folderId } } }));
      showToast("เชื่อมต่อ Google สำเร็จ");
      await runSync(token, spreadsheetId, folderId);
    } catch (e) {
      console.error("connectGoogle failed", e);
      setGoogleStatus("");
      showToast(e?.message || "เชื่อมต่อ Google ไม่สำเร็จ");
    } finally {
      setGoogleSyncing(false);
    }
  }
  async function runSync(tokenArg, spreadsheetIdArg, folderIdArg) {
    const g = data.settings.google;
    const spreadsheetId = spreadsheetIdArg || g.spreadsheetId;
    const folderId = folderIdArg || g.folderId;
    if (!spreadsheetId || !folderId) return;
    setGoogleSyncing(true);
    try {
      const token = tokenArg || await requestAccessToken(g.clientId, { interactive: false });
      const result = await syncAll({ token, spreadsheetId, folderId, data, onStatus: setGoogleStatus });
      setData(d => ({ ...d, orders: result.orders, gameAccounts: result.gameAccounts, settings: { ...d.settings, google: { ...d.settings.google, lastSyncAt: new Date().toISOString() } } }));
      setGoogleStatus("ซิงค์ล่าสุดสำเร็จ");
    } catch (e) {
      console.error("sync failed", e);
      setGoogleStatus(e?.message || "ซิงค์ไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setGoogleSyncing(false);
    }
  }
  function disconnectGoogleAccount() {
    disconnectGoogle();
    setData(d => ({ ...d, settings: { ...d.settings, google: { clientId: d.settings.google.clientId, email: "", spreadsheetId: "", folderId: "", autoSync: true, lastSyncAt: null } } }));
    setGoogleStatus("");
    showToast("ยกเลิกการเชื่อมต่อ Google แล้ว (ข้อมูลใน Sheet เดิมยังอยู่)");
  }
  function resetPinByAnswer(newPin) {
    setData(d => ({ ...d, settings: { ...d.settings, pin: newPin } }));
    setUnlocked(true);
    showToast("ตั้ง PIN ใหม่แล้ว");
  }
  function recoverFromBackup(parsed, chosenPin) {
    const migrated = migrateData(parsed);
    migrated.settings.pin = chosenPin || "";
    setData(migrated);
    setUnlocked(true);
    showToast(chosenPin ? "กู้คืนข้อมูลและตั้ง PIN ใหม่แล้ว" : "กู้คืนข้อมูลแล้ว ปิดการล็อก PIN แล้ว");
  }
  function exportExcel() {
    const wb = XLSX.utils.book_new();
    const ordersSheet = data.orders.map(o => ({
      รหัสออเดอร์: o.code, ลูกค้า: custName(o.customerId), ไอดีที่ใช้: o.customerGameId || "", ประเภท: ORDER_TYPES[o.type]?.label,
      Pokemon: o.pokemonName || "", ประเภทพิเศษ: (o.pokemonVariants || []).map(v => POKEMON_VARIANTS[v]?.label).filter(Boolean).join(", "),
      จำนวน: o.quantity || "", ราคา: o.price, ชำระแล้ว: o.paymentStatus === "paid" ? o.price : (o.paidAmount || 0),
      คงค้าง: orderBalance(o),
      ไอดีต้นทาง: o.sourceAccountId ? accName(o.sourceAccountId) : "", สถานะชำระ: PAYMENT_STATUS[o.paymentStatus]?.label,
      สถานะเทรด: o.tradeStatus ? TRADE_STATUS[o.tradeStatus]?.label : "",
      โหมดตี: (o.type !== "sell_pokemon") ? HIRE_MODES[o.hireMode]?.label : "",
      จำนวนรอบ: (o.rounds || []).length || "",
      สถานะออเดอร์: o.cancelled ? "ยกเลิกแล้ว" : "ปกติ",
      วันนัด: o.appointmentDate || "",
      หมายเหตุ: o.note || "", วันที่สร้าง: (o.createdAt || "").slice(0, 10),
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ordersSheet), "Orders");
    const custSheet = data.customers.map(c => ({ ชื่อในเกม: c.name, ไอดีในเกมทั้งหมด: (c.gameIds || []).map(g => g.value).filter(Boolean).join(", "), Facebook: c.facebook || "", หมายเหตุ: c.note || "" }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(custSheet), "Customers");
    const accSheet = data.gameAccounts.map(a => ({ ชื่นไอดี: a.name, จำนวนรายการสต๊อก: (a.stock || []).length, หมายเหตุ: a.note || "" }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(accSheet), "GameAccounts");
    const stockRows = [];
    data.gameAccounts.forEach(a => (a.stock || []).forEach(s => stockRows.push({
      ไอดี: a.name, Pokemon: s.name, ประเภทพิเศษ: (s.variants || []).map(v => POKEMON_VARIANTS[v]?.label).filter(Boolean).join(", "),
      คงเหลือ: s.quantity, แจ้งเตือนเมื่อเหลือ: s.lowStockThreshold ?? 2, ราคาต่อตัว: s.price || 0, รหัสสินค้า: s.productCode || "",
    })));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(stockRows), "Stock");
    const invSheet = data.investmentHistory.map(h => ({ ไอดี: accName(h.accountId), ประเภท: INVEST_TYPES[h.type]?.label, จำนวนเงิน: h.amount, วันที่: h.date, หมายเหตุ: h.note || "" }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(invSheet), "InvestmentHistory");
    const manualSheet = data.manualTx.map(t => ({
      ประเภท: t.type === "income" ? "รายรับ" : "รายจ่าย", รายการ: t.category || "อื่นๆ", จำนวนเงิน: t.amount,
      วันที่: t.date, ไอดีที่เกี่ยวข้อง: t.accountId ? accName(t.accountId) : "", หมายเหตุ: t.note || "",
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(manualSheet), "ManualTransactions");
    XLSX.writeFile(wb, `pgs-export-${todayStr()}.xlsx`);
    showToast("Export Excel แล้ว");
  }
  function exportPDF() { window.print(); }

  if (!loaded) {
    return (
      <div className="pgs-root" style={{ alignItems: "center", justifyContent: "center", minHeight: "100vh" }}>
        <GlobalStyle />
        <style>{NAVY_CSS}</style>
        <div className="pgs-ball" style={{ animation: "pgs-up 1s infinite alternate" }} />
      </div>
    );
  }

  if (data.settings.pin && !unlocked) {
    return (
      <LockScreen
        pin={data.settings.pin}
        pinQuestion={data.settings.pinQuestion}
        pinAnswer={data.settings.pinAnswer}
        shopName={data.settings.shopName}
        logoDataUrl={data.settings.logoDataUrl}
        onUnlock={() => setUnlocked(true)}
        onRecover={recoverFromBackup}
        onResetPin={resetPinByAnswer}
      />
    );
  }

  const stockModalProductCode = modal?.type === "stock" && modal.mode === "edit" && modal.item ? modal.item.productCode : null;
  const stockModalIsFeatured = stockModalProductCode
    ? (data.productCodes || []).some(p => p.code === stockModalProductCode && p.featuredOrder != null)
    : false;

  const ordersNode = (
    <OrdersTab
      data={data} custName={custName} accName={accName}
      initialFilter={ordersInitialFilter}
      openNew={() => setModal({ type: "order", mode: "add" })}
      openEdit={(o) => setModal({ type: "order", mode: "edit", item: o })}
      openReceipt={(o) => setModal({ type: "receipt", item: o })}
      onQuickComplete={quickComplete} onQuickCancel={promptCancelOrder}
      onQuickTrade={quickSetTradeStatus} onQuickUse={quickUseHire} onQuickHireStatus={quickSetHireStatus}
      hideTitle={isDesk}
    />
  );

  const ledgerNode = (
    <LedgerTab
      data={data} setData={setData}
      onSaveManual={saveManualTx} onDeleteManual={deleteManualTx}
      onSaveInvestment={saveInvestment} onDeleteInvestment={deleteInvestment}
      accName={accName}
      back={() => setTab("dashboard")}
      hideTitle={isDesk} monthKey={monthKey}
    />
  );

  const deskContent = () => {
    switch (tab) {
      case "orders": return ordersNode;
      case "ledger": return ledgerNode;
      case "customers": return (
        <CustomersTab
          data={data}
          openNew={() => setModal({ type: "customer", mode: "add" })}
          openEdit={(c) => setModal({ type: "customer", mode: "edit", item: c })}
          openDetail={(c) => setDetail({ type: "customer", item: c })}
          back={() => setTab("dashboard")}
        />
      );
      case "accounts": return (
        <AccountsTab
          data={data} stats={stats}
          openNew={() => setModal({ type: "account", mode: "add" })}
          openDetail={(a) => setDetail({ type: "account", item: a })}
          onMoveAccount={moveAccount}
          openCodeSearch={() => setModal({ type: "codesearch" })}
          back={() => setTab("dashboard")}
        />
      );
      case "finance": return (
        <FinanceTab
          data={data} stats={stats} custName={custName} accName={accName}
          openNew={() => setModal({ type: "tx", mode: "add" })}
          back={() => setTab("dashboard")}
          onDeleteManual={deleteManualTx} onDeleteInvestment={deleteInvestment}
          openDetail={(d) => setDetail(d)}
          hideTitle={isDesk} monthKey={monthKey}
        />
      );
      case "reports": return (
        <ReportsTab data={data} custName={custName} accName={accName} back={() => setTab("dashboard")} hideTitle={isDesk} monthKey={monthKey} />
      );
      case "settings": return (
        <SettingsTab
          data={data} setData={setData} onBackup={exportBackup} onRestore={restoreBackup} onExportExcel={exportExcel} onExportPDF={exportPDF}
          showToast={showToast} back={() => setTab("dashboard")}
          googleSyncing={googleSyncing} googleStatus={googleStatus}
          onConnectGoogle={connectGoogle} onSyncNow={() => runSync()} onDisconnectGoogle={disconnectGoogleAccount}
          openTrash={() => setModal({ type: "trash" })}
        />
      );
      default: return (
        <Dashboard
          data={data} stats={stats} custName={custName} accName={accName} goTab={navigateTab}
          openDetail={(d) => setDetail(d)}
          onGoTrade={() => { setOrdersInitialFilter("sell_pokemon"); setTab("orders"); }}
          monthKey={monthKey}
        />
      );
    }
  };

  return (
    <div className="pgs-root">
      <GlobalStyle />
      <style>{NAVY_CSS}</style>

      {isDesk ? (
        <div className="pgs-desk">
          <Sidebar
            tab={tab} go={navigateTab} data={data} stats={stats}
            open={sideOpen} onClose={() => setSideOpen(false)}
            onTrash={() => setModal({ type: "trash" })}
            onFeatured={() => setModal({ type: "featured" })}
          />
          <div className="pgs-desk-main">
            <TopBar
              title={TITLES[tab] || "หน้าหลัก"}
              sub={data.settings.shopName}
              monthKey={monthKey}
              onPrevMonth={() => setMonthKey(k => shiftMonthKey(k, -1))}
              onNextMonth={() => setMonthKey(k => shiftMonthKey(k, 1))}
              onMenu={() => setSideOpen(true)}
              onBackup={() => setTab("settings")}
              logo={data.settings.logoDataUrl}
            />
            <div className="pgs-scroll pgs-desk-body">{deskContent()}</div>
          </div>
        </div>
      ) : (
        <>
          <Header data={data} onMore={() => setMoreOpen(true)} />
          <div className="pgs-scroll">
            {tab === "dashboard" && (
              <Dashboard
                data={data} stats={stats} custName={custName} accName={accName} goTab={navigateTab}
                openDetail={(d) => setDetail(d)}
                onGoTrade={() => { setOrdersInitialFilter("sell_pokemon"); setTab("orders"); }}
                monthKey={monthKey}
              />
            )}
            {tab === "orders" && ordersNode}
          </div>
          {moreOpen && (
            <MoreSheet
              onClose={() => setMoreOpen(false)}
              go={(t) => {
                setMoreOpen(false);
                if (t === "trash") { setModal({ type: "trash" }); return; }
                if (t === "featured") { setModal({ type: "featured" }); return; }
                navigateTab(t);
              }}
            />
          )}
          {tab === "customers" && (
            <div className="pgs-panel pgs-scroll" style={{ position: "fixed", inset: "60px 0 74px 0", maxWidth: 430, margin: "0 auto", background: "var(--bg)", zIndex: 40 }}>
              <CustomersTab
                data={data}
                openNew={() => setModal({ type: "customer", mode: "add" })}
                openEdit={(c) => setModal({ type: "customer", mode: "edit", item: c })}
                openDetail={(c) => setDetail({ type: "customer", item: c })}
                back={() => setTab("dashboard")}
              />
            </div>
          )}
          {tab === "accounts" && (
            <div className="pgs-panel pgs-scroll" style={{ position: "fixed", inset: "60px 0 74px 0", maxWidth: 430, margin: "0 auto", background: "var(--bg)", zIndex: 40 }}>
              <AccountsTab
                data={data} stats={stats}
                openNew={() => setModal({ type: "account", mode: "add" })}
                openDetail={(a) => setDetail({ type: "account", item: a })}
                onMoveAccount={moveAccount}
                openCodeSearch={() => setModal({ type: "codesearch" })}
                back={() => setTab("dashboard")}
              />
            </div>
          )}
          {tab === "finance" && (
            <div className="pgs-panel pgs-scroll" style={{ position: "fixed", inset: "60px 0 74px 0", maxWidth: 430, margin: "0 auto", background: "var(--bg)", zIndex: 40 }}>
              <FinanceTab
                data={data} stats={stats} custName={custName} accName={accName}
                openNew={() => setModal({ type: "tx", mode: "add" })}
                back={() => setTab("dashboard")}
                onDeleteManual={deleteManualTx} onDeleteInvestment={deleteInvestment}
                openDetail={(d) => setDetail(d)}
                monthKey={monthKey}
              />
            </div>
          )}
          {tab === "ledger" && (
            <div className="pgs-panel pgs-scroll" style={{ position: "fixed", inset: "60px 0 74px 0", maxWidth: 430, margin: "0 auto", background: "var(--bg)", zIndex: 40 }}>
              {ledgerNode}
            </div>
          )}
          {tab === "reports" && (
            <div className="pgs-panel pgs-scroll" style={{ position: "fixed", inset: "60px 0 74px 0", maxWidth: 430, margin: "0 auto", background: "var(--bg)", zIndex: 40 }}>
              <ReportsTab data={data} custName={custName} accName={accName} back={() => setTab("dashboard")} monthKey={monthKey} />
            </div>
          )}
          {tab === "settings" && (
            <div className="pgs-panel pgs-scroll" style={{ position: "fixed", inset: "60px 0 74px 0", maxWidth: 430, margin: "0 auto", background: "var(--bg)", zIndex: 40 }}>
              <SettingsTab
                data={data} setData={setData} onBackup={exportBackup} onRestore={restoreBackup} onExportExcel={exportExcel} onExportPDF={exportPDF}
                showToast={showToast} back={() => setTab("dashboard")}
                googleSyncing={googleSyncing} googleStatus={googleStatus}
                onConnectGoogle={connectGoogle} onSyncNow={() => runSync()} onDisconnectGoogle={disconnectGoogleAccount}
                openTrash={() => setModal({ type: "trash" })}
              />
            </div>
          )}
          <BottomNav tab={tab} setTab={navigateTab} onMore={() => setMoreOpen(true)} />
          {tab !== "ledger" && (
            <button className="pgs-fab" onClick={() => setTab("ledger")}>
              <NotebookPen size={16} /> บันทึก
            </button>
          )}
        </>
      )}

      {modal?.type === "order" && (
        <OrderModal
          data={data} mode={modal.mode} item={modal.item}
          onClose={() => setModal(null)}
          onSave={(item) => { saveOrder(item, modal.mode === "add"); setModal(null); }}
          onCancel={(id, reason) => { cancelOrder(id, reason); setModal(null); }}
          onRestore={(id) => { restoreOrder(id); setModal(null); }}
          onDelete={(id) => { deleteOrder(id); setModal(null); }}
          onReceipt={(o) => setModal({ type: "receipt", item: o })}
        />
      )}
      {modal?.type === "receipt" && (
        <ReceiptModal
          order={modal.item} data={data} custName={custName} accName={accName}
          onClose={() => setModal(null)}
          onToast={showToast}
        />
      )}
      {modal?.type === "stock" && (
        <StockModal
          mode={modal.mode} item={modal.item} data={data}
          onClose={() => setModal(null)}
          onSave={(item) => { saveStock(modal.accountId, item); setModal(null); }}
          onDelete={modal.mode === "edit" ? () => { deleteStock(modal.accountId, modal.item.id); setModal(null); } : null}
          isFeatured={stockModalIsFeatured}
          onToggleFeatured={stockModalProductCode ? () => toggleFeaturedStock(stockModalProductCode) : null}
        />
      )}
      {modal?.type === "codesearch" && (
        <CodeSearchModal
          data={data}
          onClose={() => setModal(null)}
          onOpenStock={(account, item) => setModal({ type: "stock", mode: "edit", item, accountId: account.id })}
        />
      )}
      {modal?.type === "featured" && (
        <FeaturedModal
          data={data}
          onClose={() => setModal(null)}
          onToggleFeatured={toggleFeaturedStock}
          onReorder={reorderFeatured}
        />
      )}
      {modal?.type === "customer" && (
        <CustomerModal
          mode={modal.mode} item={modal.item}
          onClose={() => setModal(null)}
          onSave={(item) => { saveCustomer(item); setModal(null); }}
        />
      )}
      {modal?.type === "account" && (
        <AccountModal
          mode={modal.mode} item={modal.item} data={data}
          onClose={() => setModal(null)}
          onSave={(item) => { saveAccount(item); setModal(null); }}
        />
      )}
      {modal?.type === "tx" && (
        <TxModal
          data={data}
          presetAccount={modal.presetAccount}
          onClose={() => setModal(null)}
          onSaveInvestment={(item) => { saveInvestment(item); setModal(null); }}
          onSaveManual={(item) => { saveManualTx(item); setModal(null); }}
        />
      )}
      {modal?.type === "trash" && (
        <TrashModal
          data={data}
          onClose={() => setModal(null)}
          onRestore={restoreFromTrash}
          onPurge={purgeTrash}
        />
      )}

      {detail?.type === "debt" && (
        <DebtModal
          data={data} custName={custName}
          onClose={() => setDetail(null)}
          onOpenCustomer={(c) => setDetail({ type: "customer", item: c })}
        />
      )}
      {showBackupPrompt && (
        <Modal title="ยังไม่ได้ Backup ข้อมูล" onClose={() => setShowBackupPrompt(false)}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 16 }}>
            <AlertTriangle size={22} color="var(--yellow)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ fontSize: 13, color: "var(--text)", lineHeight: 1.5 }}>
              {data.settings.lastBackupAt
                ? `ไม่ได้ Backup ข้อมูลมา ${daysBetween(data.settings.lastBackupAt, new Date().toISOString())} วันแล้ว ข้อมูลทั้งหมดเก็บอยู่ในเครื่องนี้เครื่องเดียว หากล้าง cache หรือเปลี่ยนเครื่องโดยไม่ Backup ไว้ ข้อมูลจะหายถาวร`
                : "ยังไม่เคย Backup ข้อมูลเลย ข้อมูลทั้งหมดเก็บอยู่ในเครื่องนี้เครื่องเดียว แนะนำให้ Backup ไว้กันข้อมูลหาย"}
            </div>
          </div>
          <button className="pgs-btn pgs-btn-primary" style={{ width: "100%", marginBottom: 8 }} onClick={() => { exportBackup(); setShowBackupPrompt(false); }}>
            <Download size={15} /> Backup ตอนนี้
          </button>
          <button className="pgs-btn pgs-btn-outline" style={{ width: "100%" }} onClick={() => setShowBackupPrompt(false)}>เตือนทีหลัง</button>
        </Modal>
      )}
      {detail?.type === "duesoon" && (
        <DueSoonModal
          items={stats.dueSoonItems} data={data} custName={custName}
          onClose={() => setDetail(null)}
          onGoTo={(orderType) => { setOrdersInitialFilter(orderType || "all"); setTab("orders"); setDetail(null); }}
        />
      )}
      {detail?.type === "customer" && (
        <CustomerDetail
          item={detail.item} data={data}
          onClose={() => setDetail(null)}
          onEdit={() => { setModal({ type: "customer", mode: "edit", item: detail.item }); setDetail(null); }}
          onDelete={() => { deleteCustomer(detail.item.id); setDetail(null); }}
        />
      )}
      {detail?.type === "account" && (
        <AccountDetail
          item={data.gameAccounts.find(a => a.id === detail.item.id) || detail.item} data={data} stats={stats}
          onClose={() => setDetail(null)}
          onEdit={() => { setModal({ type: "account", mode: "edit", item: detail.item }); setDetail(null); }}
          onDelete={() => { deleteAccount(detail.item.id); setDetail(null); }}
          onAddInvestment={() => { setModal({ type: "tx", mode: "add", presetAccount: detail.item.id }); setDetail(null); }}
          onDeleteInvestment={deleteInvestment}
          onDeleteManual={deleteManualTx}
          onAddStock={() => { setModal({ type: "stock", mode: "add", accountId: detail.item.id }); setDetail(null); }}
          onEditStock={(s) => { setModal({ type: "stock", mode: "edit", item: s, accountId: detail.item.id }); setDetail(null); }}
        />
      )}

      {toast && <div className="pgs-toast">{toast}</div>}
    </div>
  );
}
