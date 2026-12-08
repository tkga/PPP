import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import {
  TrendingUp, TrendingDown, Coins, Package, Wallet, CalendarDays,
  ArrowUpRight, ArrowDownRight, Clock, AlertTriangle, CreditCard, BarChart3,
} from "lucide-react";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney, daysBetween, todayStr } from "../utils.js";
import { allIncomeEntries, allExpenseEntries } from "../payments.js";
import StatusDot from "./StatusDot.jsx";
import EmptyState from "./EmptyState.jsx";

const PERIODS = { today: { label: "วันนี้" }, month: { label: "เดือนที่เลือก" }, year: { label: "ปีนี้" } };
const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TOOLTIP = {
  background: "rgba(18,24,41,0.97)", border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12, fontSize: 12, boxShadow: "0 12px 30px rgba(0,0,0,.5)",
};

function shiftMonthKey(key, delta) {
  const [y, m] = String(key || "2000-01").split("-").map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Dashboard({ data, stats, custName, accName, goTab, openDetail, onGoTrade, monthKey }) {
  const [period, setPeriod] = useState("month");
  const recentOrders = data.orders.filter(o => !o.cancelled).slice(0, 6);

  const mk = monthKey || todayStr().slice(0, 7);

  // ยอดของเดือนที่เลือก + เทียบเดือนก่อน
  const monthAgg = useMemo(() => {
    const inc = allIncomeEntries(data);
    const exp = allExpenseEntries(data);
    const sum = (arr, prefix) => arr.filter(e => e.date.startsWith(prefix)).reduce((s, e) => s + e.amount, 0);
    const prev = shiftMonthKey(mk, -1);
    const income = sum(inc, mk);
    const expense = sum(exp, mk);
    const prevIncome = sum(inc, prev);
    return {
      income, expense, profit: income - expense,
      prevIncome,
      pct: prevIncome > 0 ? Math.round(((income - prevIncome) / prevIncome) * 100) : null,
      orders: data.orders.filter(o => !o.cancelled && (o.createdAt || "").slice(0, 7) === mk).length,
    };
  }, [data, mk]);

  const income = period === "today" ? stats.incomeToday : period === "month" ? monthAgg.income : stats.incomeYear;
  const expense = period === "today" ? stats.expenseToday : period === "month" ? monthAgg.expense : stats.expenseYear;
  const profit = period === "today" ? stats.profitToday : period === "month" ? monthAgg.profit : stats.profitYear;
  const ordersCount = period === "today" ? stats.totalOrders && data.orders.filter(o => !o.cancelled && (o.createdAt || "").slice(0, 10) === todayStr()).length : period === "month" ? monthAgg.orders : stats.totalOrders;

  const daysSinceBackup = data.settings.lastBackupAt ? daysBetween(data.settings.lastBackupAt, new Date().toISOString()) : null;
  const needsBackup = daysSinceBackup === null ? data.orders.length + data.customers.length > 0 : daysSinceBackup >= 7;

  // กราฟ 12 เดือน
  const series = useMemo(() => {
    const inc = allIncomeEntries(data);
    const exp = allExpenseEntries(data);
    const out = [];
    const now = new Date();
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const s = (arr) => arr.filter(e => e.date.startsWith(key)).reduce((a, e) => a + e.amount, 0);
      out.push({ key, label: THAI_MONTHS[d.getMonth()], income: s(inc), expense: s(exp) });
    }
    return out;
  }, [data]);

  // ลูกค้าที่ใช้จ่ายสูงสุด
  const topCustomers = useMemo(() => {
    const map = {};
    data.orders.filter(o => !o.cancelled && Number(o.paidAmount || o.price || 0) > 0).forEach(o => {
      const amt = o.paymentStatus === "paid" ? Number(o.price) || 0 : Number(o.paidAmount) || 0;
      map[o.customerId] = (map[o.customerId] || 0) + amt;
    });
    return Object.entries(map)
      .map(([id, amount]) => ({ name: custName(id), amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 6);
  }, [data]);

  const money = (v) => "฿" + fmtMoney(v);
  const payColor = (o) => (o.paymentStatus === "paid" ? "var(--green)" : o.paymentStatus === "partial" ? "var(--yellow)" : "var(--red)");
  const payBg = (o) => (o.paymentStatus === "paid" ? "rgba(47,211,154,.14)" : o.paymentStatus === "partial" ? "rgba(255,201,60,.14)" : "rgba(255,92,122,.14)");

  return (
    <div>
      {/* ---------- การ์ดกำไรหลัก ---------- */}
      <div className="dk-hero" style={{ marginBottom: 14 }}>
        <div className="pgs-row" style={{ marginBottom: 4 }}>
          <span className="dk-label">กำไรสุทธิ · {PERIODS[period].label}</span>
          {profit >= 0 ? <TrendingUp size={17} color="var(--green)" /> : <TrendingDown size={17} color="var(--red)" />}
        </div>
        <div className={"dk-num" + (profit < 0 ? " neg" : "")}>{money(profit)}</div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 18 }}>
          {[
            { k: "รายรับ", v: money(income), c: "var(--green)" },
            { k: "รายจ่าย", v: money(expense), c: "var(--red)" },
            { k: "ออเดอร์", v: ordersCount, c: "var(--yellow)" },
          ].map(x => (
            <div key={x.k} className="dk-mini">
              <div className="k">{x.k}</div>
              <div className="v" style={{ color: x.c }}>{x.v}</div>
            </div>
          ))}
        </div>

        <div className="dk-seg" style={{ marginTop: 16 }}>
          {Object.entries(PERIODS).map(([k, v]) => (
            <button key={k} className={period === k ? "on" : ""} onClick={() => setPeriod(k)}>{v.label}</button>
          ))}
        </div>
      </div>

      {/* ---------- แจ้งเตือน ---------- */}
      {needsBackup && (
        <button onClick={() => goTab("settings")} className="dk-alert" style={{ marginBottom: 12 }}>
          <AlertTriangle size={18} color="var(--yellow)" />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: "var(--yellow)" }}>
              {daysSinceBackup === null ? "ยังไม่เคย Backup ข้อมูล" : `ไม่ได้ Backup มา ${daysSinceBackup} วันแล้ว`}
            </div>
            <div style={{ fontSize: 10.5, color: "var(--muted)" }}>ข้อมูลอยู่ในเครื่องนี้เครื่องเดียว · แตะเพื่อไปหน้าตั้งค่า</div>
          </div>
        </button>
      )}

      {/* ---------- KPI 4 ช่อง ---------- */}
      <div className="dk-grid4" style={{ marginBottom: 16 }}>
        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(47,211,154,.14)" }}><TrendingUp size={16} color="var(--green)" /></div>
          <div className="dk-kpi-k">รายรับเดือนนี้</div>
          <div className="dk-kpi-v" style={{ color: "var(--green)" }}>{money(monthAgg.income)}</div>
          {monthAgg.pct !== null && (
            <div className="dk-kpi-d" style={{ color: monthAgg.pct >= 0 ? "var(--green)" : "var(--red)" }}>
              {monthAgg.pct >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
              {monthAgg.pct >= 0 ? "+" : ""}{monthAgg.pct}% เทียบเดือนก่อน
            </div>
          )}
        </div>

        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(255,92,122,.14)" }}><TrendingDown size={16} color="var(--red)" /></div>
          <div className="dk-kpi-k">รายจ่ายเดือนนี้</div>
          <div className="dk-kpi-v" style={{ color: "var(--red)" }}>{money(monthAgg.expense)}</div>
          <div className="dk-kpi-d" style={{ color: "var(--muted)" }}>กำไร {money(monthAgg.profit)}</div>
        </div>

        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(255,201,60,.14)" }}><Coins size={16} color="var(--yellow)" /></div>
          <div className="dk-kpi-k">ลงทุนทั้งหมด</div>
          <div className="dk-kpi-v" style={{ color: "var(--yellow)" }}>{money(stats.totalInvestment)}</div>
          <div className="dk-kpi-d" style={{ color: "var(--muted)" }}>{data.gameAccounts.length} ไอดีเกม</div>
        </div>

        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(91,140,255,.14)" }}><Package size={16} color="var(--blue)" /></div>
          <div className="dk-kpi-k">ออเดอร์ทั้งหมด</div>
          <div className="dk-kpi-v" style={{ color: "var(--blue)" }}>{stats.totalOrders}</div>
          <div className="dk-kpi-d" style={{ color: "var(--muted)" }}>รอชำระ {stats.pendingPayment} รายการ</div>
        </div>
      </div>

      {/* ---------- กราฟ + ลูกค้า ---------- */}
      <div className="dk-grid2">
        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">รายรับ-รายจ่าย 12 เดือน</div>
              <div className="dk-panel-s">นับตามวันที่ได้รับเงินจริง</div>
            </div>
            <button onClick={() => goTab("reports")} className="pgs-btn pgs-btn-outline" style={{ padding: "7px 12px", fontSize: 11.5 }}>ดูรายงาน</button>
          </div>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={series} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dkInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7ff0c4" /><stop offset="100%" stopColor="#2fd39a" />
                  </linearGradient>
                  <linearGradient id="dkExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff9db0" /><stop offset="100%" stopColor="#ff5c7a" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.06)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#8b93b0", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#8b93b0", fontSize: 10 }} axisLine={false} tickLine={false} width={54} />
                <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,.05)" }} formatter={(v) => "฿" + fmtMoney(v)} />
                <Bar dataKey="income" fill="url(#dkInc)" radius={[5, 5, 0, 0]} name="รายรับ" maxBarSize={20} />
                <Bar dataKey="expense" fill="url(#dkExp)" radius={[5, 5, 0, 0]} name="รายจ่าย" maxBarSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">ลูกค้าใช้จ่ายสูงสุด</div>
              <div className="dk-panel-s">ประมาณการจากรายการที่ชำระแล้ว</div>
            </div>
          </div>
          {topCustomers.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
            <div className="dk-list">
              {topCustomers.map((c, i) => (
                <div key={c.name} className="dk-li">
                  <span className="dk-rank" style={{
                    background: i === 0 ? "rgba(255,201,60,.18)" : "rgba(255,255,255,.06)",
                    color: i === 0 ? "var(--yellow)" : "var(--muted)",
                  }}>{i + 1}</span>
                  <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600 }}>{c.name}</span>
                  <span className="pgs-mono" style={{ fontSize: 12.5, fontWeight: 800, color: "var(--green)" }}>{money(c.amount)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ---------- แจ้งเตือน + ออเดอร์ล่าสุด ---------- */}
      <div className="dk-grid3" style={{ marginTop: 16 }}>
        {stats.totalDue > 0 && (
          <button onClick={() => openDetail({ type: "debt" })} className="dk-alert danger">
            <CreditCard size={18} color="var(--red)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, color: "var(--red)" }}>ยอดค้างชำระ {money(stats.totalDue)}</div>
              <div style={{ fontSize: 10.5, color: "var(--muted)" }}>ดูรายลูกค้า</div>
            </div>
          </button>
        )}
        {stats.dueSoonCount > 0 && (
          <button onClick={() => openDetail({ type: "duesoon" })} className="dk-alert">
            <Clock size={18} color="var(--yellow)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, color: "var(--yellow)" }}>ใกล้ถึงกำหนด {stats.dueSoonCount} รายการ</div>
              <div style={{ fontSize: 10.5, color: "var(--muted)" }}>ภายใน 7 วัน</div>
            </div>
          </button>
        )}
        {stats.lowStockCount > 0 && (
          <button onClick={() => goTab("accounts")} className="dk-alert danger">
            <AlertTriangle size={18} color="var(--red)" />
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 12.5, color: "var(--red)" }}>สต๊อกใกล้หมด {stats.lowStockCount}</div>
              <div style={{ fontSize: 10.5, color: "var(--muted)" }}>ดูไอดีเกม</div>
            </div>
          </button>
        )}
      </div>

      <div className="dk-panel" style={{ marginTop: 16 }}>
        <div className="dk-panel-h">
          <div>
            <div className="dk-panel-t">ออเดอร์ล่าสุด</div>
            <div className="dk-panel-s">ออเดอร์ที่ยังไม่ยกเลิก ล่าสุด {recentOrders.length} รายการ</div>
          </div>
          <button onClick={() => goTab("orders")} className="pgs-btn pgs-btn-outline" style={{ padding: "7px 12px", fontSize: 11.5 }}>ดูทั้งหมด</button>
        </div>
        {recentOrders.length === 0 ? <EmptyState text="ยังไม่มีออเดอร์" /> : (
          <div className="dk-list">
            {recentOrders.map(o => (
              <div key={o.id} className="dk-li">
                <div className="dk-li-ico" style={{ background: payBg(o) }}>{ORDER_TYPES[o.type].emoji}</div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5 }}>{custName(o.customerId)}</div>
                  <div className="pgs-mono" style={{ fontSize: 10, color: "var(--muted)" }}>{o.code}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="pgs-mono" style={{ fontWeight: 800, fontSize: 12.5 }}>{money(o.price)}</div>
                  <StatusDot payment={o.paymentStatus} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
