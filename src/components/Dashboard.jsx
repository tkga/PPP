import { useState, useMemo } from "react";
import {
  Package, ChevronRight, TrendingUp, TrendingDown, Download, Clock, Coins, AlertTriangle, CalendarDays, Wallet,
} from "lucide-react";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney, daysBetween, todayStr } from "../utils.js";
import { allIncomeEntries, allExpenseEntries } from "../payments.js";
import StatusDot from "./StatusDot.jsx";
import StatCard from "./StatCard.jsx";
import EmptyState from "./EmptyState.jsx";

const PERIODS = { today: { label: "วันนี้" }, month: { label: "เดือนนี้" }, year: { label: "ปีนี้" } };
const HERO_BG = "linear-gradient(135deg, rgba(255,203,5,0.16) 0%, rgba(77,104,224,0.12) 45%, rgba(51,196,129,0.14) 100%)";

export default function Dashboard({ data, stats, custName, accName, goTab, openDetail, onGoTrade }) {
  const [period, setPeriod] = useState("today");
  const recentOrders = data.orders.filter(o => !o.cancelled).slice(0, 4);

  const income = period === "today" ? stats.incomeToday : period === "month" ? stats.incomeMonth : stats.incomeYear;
  const expense = period === "today" ? stats.expenseToday : period === "month" ? stats.expenseMonth : stats.expenseYear;
  const profit = period === "today" ? stats.profitToday : period === "month" ? stats.profitMonth : stats.profitYear;

  const daysSinceBackup = data.settings.lastBackupAt ? daysBetween(data.settings.lastBackupAt, new Date().toISOString()) : null;
  const needsBackup = daysSinceBackup === null ? data.orders.length + data.customers.length > 0 : daysSinceBackup >= 7;

  const periodOrders = useMemo(() => {
    const today = todayStr();
    const mk = today.slice(0, 7);
    const yk = today.slice(0, 4);
    const count = (pred) => data.orders.filter(o => !o.cancelled && pred((o.createdAt || "").slice(0, 10))).length;
    return {
      today: count(d => d === today),
      month: count(d => d.startsWith(mk)),
      year: count(d => d.startsWith(yk)),
    };
  }, [data.orders]);

  const summary = useMemo(() => {
    const inc = allIncomeEntries(data);
    const exp = allExpenseEntries(data);
    const today = todayStr();
    const mk = today.slice(0, 7);
    const yk = today.slice(0, 4);
    const sum = (arr, prefix) => arr.filter(e => e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0);
    const cnt = (prefix) => data.orders.filter(o => !o.cancelled && (o.createdAt || "").slice(0, 10).startsWith(prefix)).length;
    const mi = sum(inc, mk), me = sum(exp, mk);
    const yi = sum(inc, yk), ye = sum(exp, yk);
    return {
      month: { income: mi, expense: me, profit: mi - me, orders: cnt(mk) },
      year: { income: yi, expense: ye, profit: yi - ye, orders: cnt(yk) },
    };
  }, [data]);

  const money = (v) => "฿" + fmtMoney(v);

  return (
    <div className="pgs-dash">
      <div>
        {needsBackup && (
          <button onClick={() => goTab("settings")} className="pgs-card" style={{ marginBottom: 12, width: "100%", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, borderColor: "rgba(255,203,5,0.4)" }}>
            <Download size={18} color="var(--yellow)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--yellow)" }}>{daysSinceBackup === null ? "ยังไม่เคย Backup ข้อมูล" : `ไม่ได้ Backup มา ${daysSinceBackup} วันแล้ว`}</div>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>ข้อมูลอยู่ในเครื่องนี้เครื่องเดียว แตะเพื่อไปหน้าตั้งค่า</div>
            </div>
            <ChevronRight size={16} color="var(--muted)" />
          </button>
        )}

        <div className="pgs-row" style={{ marginBottom: 10 }}>
          <div className="pgs-sectiontitle" style={{ margin: 0 }}>ภาพรวม</div>
          <div style={{ display: "flex", gap: 4 }}>
            {Object.entries(PERIODS).map(([k, v]) => (
              <button key={k} className={"pgs-chip" + (period === k ? " active" : "")} onClick={() => setPeriod(k)}>{v.label}</button>
            ))}
          </div>
        </div>

        <div className="pgs-card" style={{ marginBottom: 16, padding: 16, background: HERO_BG, border: "1px solid rgba(255,255,255,0.08)" }}>
          <div className="pgs-row" style={{ marginBottom: 2 }}>
            <span style={{ fontSize: 11, color: "var(--muted)" }}>กำไรสุทธิ · {PERIODS[period].label}</span>
            {profit >= 0 ? <TrendingUp size={15} color="var(--green)" /> : <TrendingDown size={15} color="var(--red)" />}
          </div>
          <div className="pgs-mono" style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.15, marginBottom: 14, color: profit >= 0 ? "var(--green)" : "var(--red)" }}>
            {money(profit)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
            <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: "8px 10px" }}>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>รายรับ</div>
              <div className="pgs-mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--green)" }}>{money(income)}</div>
            </div>
            <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: "8px 10px" }}>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>รายจ่าย</div>
              <div className="pgs-mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--red)" }}>{money(expense)}</div>
            </div>
            <div style={{ background: "rgba(0,0,0,0.2)", borderRadius: 12, padding: "8px 10px" }}>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>ออเดอร์</div>
              <div className="pgs-mono" style={{ fontSize: 14, fontWeight: 700, color: "var(--yellow)" }}>{periodOrders[period]}</div>
            </div>
          </div>
        </div>

        <div className="pgs-sectiontitle">ยอดรายเดือน / รายปี</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
          <button onClick={() => goTab("reports")} className="pgs-card" style={{ textAlign: "left", cursor: "pointer", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <CalendarDays size={15} color="var(--yellow)" />
              <span style={{ fontSize: 12, fontWeight: 700 }}>เดือนนี้</span>
            </div>
            <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--green)" }}>{money(summary.month.income)}</div>
            <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>
              รายจ่าย {money(summary.month.expense)} · กำไร {money(summary.month.profit)}
            </div>
            <div style={{ fontSize: 10, color: "var(--muted)" }}>{summary.month.orders} ออเดอร์</div>
          </button>
          <button onClick={() => goTab("reports")} className="pgs-card" style={{ textAlign: "left", cursor: "pointer", padding: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 8 }}>
              <Wallet size={15} color="var(--green)" />
              <span style={{ fontSize: 12, fontWeight: 700 }}>ปีนี้</span>
            </div>
            <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--green)" }}>{money(summary.year.income)}</div>
            <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>
              รายจ่าย {money(summary.year.expense)} · กำไร {money(summary.year.profit)}
            </div>
            <div style={{ fontSize: 10, color: "var(--muted)" }}>{summary.year.orders} ออเดอร์</div>
          </button>
        </div>

        <div className="pgs-sectiontitle">เงินลงทุน</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
          <StatCard icon={Coins} label="ลงทุนทั้งหมด" value={money(stats.totalInvestment)} color="var(--yellow)" />
          <StatCard icon={Package} label="ออเดอร์ทั้งหมด" value={stats.totalOrders} />
        </div>

        <div className="pgs-sectiontitle">รอดำเนินการ</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
          <button onClick={() => goTab("orders")} className="pgs-statcard" style={{ cursor: "pointer", textAlign: "left" }}>
            <div style={{ fontSize: 10, color: "var(--muted)", marginBottom: 4 }}>รอชำระ/ค้าง</div>
            <div className="pgs-mono" style={{ fontSize: 18, fontWeight: 700, color: "var(--red)" }}>{stats.pendingPayment}</div>
          </button>
          <button onClick={onGoTrade} className="pgs-statcard" style={{ cursor: "pointer", textAlign: "left" }}>
            <div style={{ fontSize: 10, color: "var(--muted)", marginBottom: 4 }}>รอเทรด</div>
            <div className="pgs-mono" style={{ fontSize: 18, fontWeight: 700, color: "var(--muted)" }}>{stats.pendingTrade}</div>
          </button>
          <button onClick={onGoTrade} className="pgs-statcard" style={{ cursor: "pointer", textAlign: "left" }}>
            <div style={{ fontSize: 10, color: "var(--muted)", marginBottom: 4 }}>ทำ 3 ใจ</div>
            <div className="pgs-mono" style={{ fontSize: 18, fontWeight: 700, color: "var(--yellow)" }}>{stats.threeHearts}</div>
          </button>
        </div>
      </div>

      <div>
        {stats.totalDue > 0 && (
          <button onClick={() => openDetail({ type: "debt" })} className="pgs-card" style={{ marginBottom: 10, borderColor: "rgba(255,84,112,0.4)", width: "100%", textAlign: "left", cursor: "pointer" }}>
            <div className="pgs-row">
              <span style={{ fontSize: 12, color: "var(--muted)" }}>ยอดค้างชำระรวม · แตะเพื่อดูรายลูกค้า</span>
              <span className="pgs-mono" style={{ fontWeight: 700, fontSize: 16, color: "var(--red)" }}>{money(stats.totalDue)}</span>
            </div>
          </button>
        )}

        {stats.dueSoonCount > 0 && (
          <button onClick={() => openDetail({ type: "duesoon" })} className="pgs-card" style={{ marginBottom: 10, width: "100%", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, borderColor: "rgba(255,203,5,0.4)" }}>
            <Clock size={18} color="var(--yellow)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--yellow)" }}>นัดหมาย/รอบตีใกล้ถึงกำหนด {stats.dueSoonCount} รายการ</div>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>ภายใน 7 วัน · แตะเพื่อดูรายการ</div>
            </div>
            <ChevronRight size={16} color="var(--muted)" />
          </button>
        )}

        {stats.lowStockCount > 0 && (
          <button onClick={() => goTab("accounts")} className="pgs-card" style={{ marginBottom: 10, width: "100%", textAlign: "left", cursor: "pointer", display: "flex", alignItems: "center", gap: 10, borderColor: "rgba(255,84,112,0.4)" }}>
            <AlertTriangle size={18} color="var(--red)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--red)" }}>สต๊อกใกล้หมด {stats.lowStockCount} รายการ</div>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>แตะเพื่อดูไอดีเกม</div>
            </div>
            <ChevronRight size={16} color="var(--muted)" />
          </button>
        )}

        <div className="pgs-row" style={{ marginTop: 6, marginBottom: 8 }}>
          <div className="pgs-sectiontitle" style={{ margin: 0 }}>ออเดอร์ล่าสุด</div>
          <button onClick={() => goTab("orders")} style={{ background: "none", border: "none", color: "var(--yellow)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>ดูทั้งหมด</button>
        </div>
        {recentOrders.length === 0 ? <EmptyState text="ยังไม่มีออเดอร์" /> : recentOrders.map(o => (
          <div key={o.id} className="pgs-card" style={{ marginBottom: 8 }}>
            <div className="pgs-row">
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 18 }}>{ORDER_TYPES[o.type].emoji}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{custName(o.customerId)}</div>
                  <div className="pgs-mono" style={{ fontSize: 10, color: "var(--muted)" }}>{o.code}</div>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="pgs-mono" style={{ fontWeight: 700, fontSize: 13 }}>{money(o.price)}</div>
                <StatusDot payment={o.paymentStatus} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
