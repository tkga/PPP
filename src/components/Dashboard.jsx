import { useState, useMemo } from "react";
import {
  ChevronRight, TrendingUp, TrendingDown, Download, Clock, Coins, AlertTriangle,
  CalendarDays, Wallet, ArrowUpRight, ArrowDownRight, Package, BarChart3, Receipt, CreditCard,
} from "lucide-react";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney, daysBetween, todayStr } from "../utils.js";
import { allIncomeEntries, allExpenseEntries } from "../payments.js";
import StatusDot from "./StatusDot.jsx";
import EmptyState from "./EmptyState.jsx";

const PERIODS = { today: { label: "วันนี้" }, month: { label: "เดือนนี้" }, year: { label: "ปีนี้" } };
const WD = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];
const THAI_DAYS = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];
const THAI_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

function iso(d) {
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export default function Dashboard({ data, stats, custName, accName, goTab, openDetail, onGoTrade }) {
  const [period, setPeriod] = useState("today");
  const recentOrders = data.orders.filter(o => !o.cancelled).slice(0, 5);

  const income = period === "today" ? stats.incomeToday : period === "month" ? stats.incomeMonth : stats.incomeYear;
  const expense = period === "today" ? stats.expenseToday : period === "month" ? stats.expenseMonth : stats.expenseYear;
  const profit = period === "today" ? stats.profitToday : period === "month" ? stats.profitMonth : stats.profitYear;

  const daysSinceBackup = data.settings.lastBackupAt ? daysBetween(data.settings.lastBackupAt, new Date().toISOString()) : null;
  const needsBackup = daysSinceBackup === null ? data.orders.length + data.customers.length > 0 : daysSinceBackup >= 7;

  // วัน/เดือน สำหรับหัวหน้า
  const todayLabel = useMemo(() => {
    const n = new Date();
    return `${THAI_DAYS[n.getDay()]}ที่ ${n.getDate()} ${THAI_MONTHS[n.getMonth()]} ${n.getFullYear() + 543}`;
  }, []);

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

  // ยอดรายเดือน/รายปี + เทียบเดือนก่อน
  const summary = useMemo(() => {
    const inc = allIncomeEntries(data);
    const exp = allExpenseEntries(data);
    const today = todayStr();
    const mk = today.slice(0, 7);
    const yk = today.slice(0, 4);
    const sum = (arr, prefix) => arr.filter(e => e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0);
    const cnt = (prefix) => data.orders.filter(o => !o.cancelled && (o.createdAt || "").slice(0, 10).startsWith(prefix)).length;

    const now = new Date();
    const pm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const pmKey = `${pm.getFullYear()}-${String(pm.getMonth() + 1).padStart(2, "0")}`;
    const prevIncome = sum(inc, pmKey);

    const mi = sum(inc, mk), me = sum(exp, mk);
    const yi = sum(inc, yk), ye = sum(exp, yk);
    const pct = prevIncome > 0 ? Math.round(((mi - prevIncome) / prevIncome) * 100) : null;
    return {
      month: { income: mi, expense: me, profit: mi - me, orders: cnt(mk), pct },
      year: { income: yi, expense: ye, profit: yi - ye, orders: cnt(yk) },
    };
  }, [data]);

  // กราฟ 7 วันล่าสุด
  const week = useMemo(() => {
    const inc = allIncomeEntries(data);
    const exp = allExpenseEntries(data);
    const out = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 86400000);
      const key = iso(d);
      const s = (arr) => arr.filter(e => e.date === key).reduce((a, e) => a + e.amount, 0);
      out.push({ key, label: WD[d.getDay()], income: s(inc), expense: s(exp), isToday: i === 0 });
    }
    const max = Math.max(1, ...out.flatMap(o => [o.income, o.expense]));
    const income = out.reduce((s, o) => s + o.income, 0);
    const expense = out.reduce((s, o) => s + o.expense, 0);
    return { days: out, max, income, expense, profit: income - expense };
  }, [data]);

  const money = (v) => "฿" + fmtMoney(v);
  const payColor = (o) => (o.paymentStatus === "paid" ? "var(--green)" : o.paymentStatus === "partial" ? "var(--yellow)" : "var(--red)");
  const shopName = data.settings.shopName || "Pokémon GO Shop";

  return (
    <div className="pgs-dash">
      {/* ================= คอลัมน์ซ้าย ================= */}
      <div className="pgs-col">
        {/* หัวเรื่อง */}
        <div className="pgs-greet">
          <div>
            <div className="pgs-greet-sub">{todayLabel}</div>
            <div className="pgs-greet-title">ภาพรวมร้าน</div>
          </div>
          <button className="pgs-ico-btn" onClick={() => goTab("reports")} title="ดูรายงาน">
            <BarChart3 size={19} />
          </button>
        </div>

        {needsBackup && (
          <button onClick={() => goTab("settings")} className="pgs-alert">
            <Download size={18} color="var(--yellow)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13, color: "var(--yellow)" }}>
                {daysSinceBackup === null ? "ยังไม่เคย Backup ข้อมูล" : `ไม่ได้ Backup มา ${daysSinceBackup} วันแล้ว`}
              </div>
              <div style={{ fontSize: 10.5, color: "var(--muted)" }}>แตะเพื่อไปหน้าตั้งค่า</div>
            </div>
            <ChevronRight size={16} color="var(--muted)" />
          </button>
        )}

        {/* ตัวเลือกช่วงเวลา */}
        <div className="pgs-seg">
          {Object.entries(PERIODS).map(([k, v]) => (
            <button key={k} className={period === k ? "on" : ""} onClick={() => setPeriod(k)}>{v.label}</button>
          ))}
        </div>

        {/* การ์ดกำไร */}
        <div className="pgs-hero pgs-anim">
          <div className="pgs-row" style={{ marginBottom: 4 }}>
            <span className="pgs-hero-label">กำไรสุทธิ · {PERIODS[period].label}</span>
            {profit >= 0
              ? <TrendingUp size={17} color="var(--green)" />
              : <TrendingDown size={17} color="var(--red)" />}
          </div>
          <div className={"pgs-hero-num" + (profit < 0 ? " neg" : "")}>{money(profit)}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginTop: 18 }}>
            {[
              { k: "รายรับ", v: money(income), c: "var(--green)" },
              { k: "รายจ่าย", v: money(expense), c: "var(--red)" },
              { k: "ออเดอร์", v: periodOrders[period], c: "var(--yellow)" },
            ].map(x => (
              <div key={x.k} className="pgs-hero-mini">
                <div className="k">{x.k}</div>
                <div className="v" style={{ color: x.c }}>{x.v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* KPI 4 ช่อง */}
        <div className="pgs-kpis" style={{ marginTop: 12 }}>
          <div className="pgs-kpi">
            <div className="pgs-kpi-ico" style={{ background: "rgba(53,211,154,0.14)" }}>
              <TrendingUp size={16} color="var(--green)" />
            </div>
            <div className="pgs-kpi-k">รายรับ{({ today: "วันนี้", month: "เดือนนี้", year: "ปีนี้" })[period]}</div>
            <div className="pgs-kpi-v" style={{ color: "var(--green)" }}>{money(income)}</div>
          </div>
          <div className="pgs-kpi">
            <div className="pgs-kpi-ico" style={{ background: "rgba(255,92,122,0.14)" }}>
              <TrendingDown size={16} color="var(--red)" />
            </div>
            <div className="pgs-kpi-k">รายจ่าย{({ today: "วันนี้", month: "เดือนนี้", year: "ปีนี้" })[period]}</div>
            <div className="pgs-kpi-v" style={{ color: "var(--red)" }}>{money(expense)}</div>
          </div>
          <div className="pgs-kpi">
            <div className="pgs-kpi-ico" style={{ background: "rgba(255,201,60,0.14)" }}>
              <Coins size={16} color="var(--yellow)" />
            </div>
            <div className="pgs-kpi-k">ลงทุนทั้งหมด</div>
            <div className="pgs-kpi-v" style={{ color: "var(--yellow)" }}>{money(stats.totalInvestment)}</div>
          </div>
          <div className="pgs-kpi">
            <div className="pgs-kpi-ico" style={{ background: "rgba(109,139,255,0.14)" }}>
              <Package size={16} color="var(--blue)" />
            </div>
            <div className="pgs-kpi-k">ออเดอร์ทั้งหมด</div>
            <div className="pgs-kpi-v" style={{ color: "var(--blue)" }}>{stats.totalOrders}</div>
          </div>
        </div>

        {/* เดือนนี้ / ปีนี้ */}
        <div className="pgs-sectiontitle">ยอดรายเดือน / รายปี</div>
        <div className="pgs-2col">
          <button onClick={() => goTab("reports")} className="pgs-card pgs-anim" style={{ padding: 14, textAlign: "left", cursor: "pointer" }}>
            <div className="pgs-kpi-ico" style={{ background: "rgba(255,201,60,0.14)", marginBottom: 8 }}>
              <CalendarDays size={15} color="var(--yellow)" />
            </div>
            <div className="pgs-kpi-k">เดือนนี้</div>
            <div className="pgs-kpi-v" style={{ color: "var(--green)" }}>{money(summary.month.income)}</div>
            <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>
              จ่าย {money(summary.month.expense)} · กำไร {money(summary.month.profit)}
            </div>
            {summary.month.pct !== null && (
              <div className="pgs-kpi-d" style={{ color: summary.month.pct >= 0 ? "var(--green)" : "var(--red)" }}>
                {summary.month.pct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                {summary.month.pct >= 0 ? "+" : ""}{summary.month.pct}% เทียบเดือนก่อน
              </div>
            )}
            <div style={{ fontSize: 10, color: "var(--muted)" }}>{summary.month.orders} ออเดอร์</div>
          </button>

          <button onClick={() => goTab("reports")} className="pgs-card pgs-anim" style={{ padding: 14, textAlign: "left", cursor: "pointer" }}>
            <div className="pgs-kpi-ico" style={{ background: "rgba(53,211,154,0.14)", marginBottom: 8 }}>
              <Wallet size={15} color="var(--green)" />
            </div>
            <div className="pgs-kpi-k">ปีนี้</div>
            <div className="pgs-kpi-v" style={{ color: "var(--green)" }}>{money(summary.year.income)}</div>
            <div style={{ fontSize: 10, color: "var(--muted)", marginTop: 4 }}>
              จ่าย {money(summary.year.expense)} · กำไร {money(summary.year.profit)}
            </div>
            <div className="pgs-kpi-d" style={{ color: "var(--muted)" }}>{summary.year.orders} ออเดอร์ทั้งปี</div>
          </button>
        </div>

        {/* รอดำเนินการ */}
        <div className="pgs-sectiontitle">รอดำเนินการ</div>
        <div className="pgs-3col">
          <button onClick={() => goTab("orders")} className="pgs-statcard" style={{ padding: 12, textAlign: "left", cursor: "pointer" }}>
            <div style={{ fontSize: 10, color: "var(--muted)" }}>รอชำระ</div>
            <div className="pgs-mono" style={{ fontSize: 22, fontWeight: 800, color: "var(--red)" }}>{stats.pendingPayment}</div>
          </button>
          <button onClick={onGoTrade} className="pgs-statcard" style={{ padding: 12, textAlign: "left", cursor: "pointer" }}>
            <div style={{ fontSize: 10, color: "var(--muted)" }}>รอเทรด</div>
            <div className="pgs-mono" style={{ fontSize: 22, fontWeight: 800, color: "var(--blue)" }}>{stats.pendingTrade}</div>
          </button>
          <button onClick={onGoTrade} className="pgs-statcard" style={{ padding: 12, textAlign: "left", cursor: "pointer" }}>
            <div style={{ fontSize: 10, color: "var(--muted)" }}>ทำ 3 ใจ</div>
            <div className="pgs-mono" style={{ fontSize: 22, fontWeight: 800, color: "var(--yellow)" }}>{stats.threeHearts}</div>
          </button>
        </div>
      </div>

      {/* ================= คอลัมน์ขวา ================= */}
      <div className="pgs-col">
        {/* กราฟ 7 วัน */}
        <div className="pgs-card pgs-anim" style={{ padding: 15 }}>
          <div className="pgs-row" style={{ marginBottom: 14 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>7 วันล่าสุด</div>
              <div style={{ fontSize: 10.5, color: "var(--muted)" }}>รับ {money(week.income)} · จ่าย {money(week.expense)}</div>
            </div>
            <div className="pgs-mono" style={{ fontWeight: 800, fontSize: 15, color: week.profit >= 0 ? "var(--green)" : "var(--red)" }}>
              {week.profit >= 0 ? "+" : ""}{money(week.profit)}
            </div>
          </div>
          <div className="pgs-week">
            {week.days.map(d => (
              <div key={d.key} className="pgs-week-col">
                <div className="pgs-week-bars">
                  <div title={"รายรับ " + money(d.income)} className="pgs-week-b" style={{ height: Math.max(4, (d.income / week.max) * 68), background: "linear-gradient(180deg,#5fe9ab,#1fc98c)" }} />
                  <div title={"รายจ่าย " + money(d.expense)} className="pgs-week-b" style={{ height: Math.max(4, (d.expense / week.max) * 68), background: "linear-gradient(180deg,#ff8fa1,#ff4d6d)" }} />
                </div>
                <div className={"pgs-week-l" + (d.isToday ? " today" : "")}>{d.label}</div>
              </div>
            ))}
          </div>
          <div className="pgs-legend" style={{ marginTop: 12, paddingTop: 11, borderTop: "1px solid rgba(255,255,255,0.07)" }}>
            <span><i style={{ background: "var(--green)" }} />รายรับ</span>
            <span><i style={{ background: "var(--red)" }} />รายจ่าย</span>
          </div>
        </div>

        {/* แจ้งเตือน */}
        <div style={{ marginTop: 12 }}>
          {stats.totalDue > 0 && (
            <button onClick={() => openDetail({ type: "debt" })} className="pgs-alert danger">
              <CreditCard size={18} color="var(--red)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "var(--red)" }}>ยอดค้างชำระ {money(stats.totalDue)}</div>
                <div style={{ fontSize: 10.5, color: "var(--muted)" }}>แตะเพื่อดูรายลูกค้า</div>
              </div>
              <ChevronRight size={16} color="var(--muted)" />
            </button>
          )}

          {stats.dueSoonCount > 0 && (
            <button onClick={() => openDetail({ type: "duesoon" })} className="pgs-alert">
              <Clock size={18} color="var(--yellow)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "var(--yellow)" }}>
                  นัดหมาย/รอบตี {stats.dueSoonCount} รายการ
                </div>
                <div style={{ fontSize: 10.5, color: "var(--muted)" }}>ภายใน 7 วัน · แตะเพื่อดูรายการ</div>
              </div>
              <ChevronRight size={16} color="var(--muted)" />
            </button>
          )}

          {stats.lowStockCount > 0 && (
            <button onClick={() => goTab("accounts")} className="pgs-alert danger">
              <AlertTriangle size={18} color="var(--red)" />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, fontSize: 13, color: "var(--red)" }}>สต๊อกใกล้หมด {stats.lowStockCount} รายการ</div>
                <div style={{ fontSize: 10.5, color: "var(--muted)" }}>แตะเพื่อดูไอดีเกม</div>
              </div>
              <ChevronRight size={16} color="var(--muted)" />
            </button>
          )}
        </div>

        {/* ออเดอร์ล่าสุด */}
        <div className="pgs-row" style={{ marginTop: 16, marginBottom: 10 }}>
          <div className="pgs-sectiontitle" style={{ margin: 0 }}>ออเดอร์ล่าสุด</div>
          <button onClick={() => goTab("orders")} className="pgs-btn pgs-btn-ghost" style={{ padding: "5px 10px", fontSize: 11.5 }}>ดูทั้งหมด</button>
        </div>

        {recentOrders.length === 0 ? <EmptyState text="ยังไม่มีออเดอร์" /> : recentOrders.map(o => (
          <div key={o.id} className="pgs-item">
            <div className="pgs-item-ico" style={{ background: `rgba(${o.paymentStatus === "paid" ? "53,211,154" : o.paymentStatus === "partial" ? "255,201,60" : "255,92,122"},0.14)` }}>
              {ORDER_TYPES[o.type].emoji}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 13 }}>{custName(o.customerId)}</div>
              <div className="pgs-mono" style={{ fontSize: 10, color: "var(--muted)" }}>{o.code}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div className="pgs-mono" style={{ fontWeight: 800, fontSize: 13 }}>{money(o.price)}</div>
              <StatusDot payment={o.paymentStatus} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
