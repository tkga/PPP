import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid,
} from "recharts";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney } from "../utils.js";
import { allIncomeEntries, allExpenseEntries, paidAmountOf } from "../payments.js";
import EmptyState from "./EmptyState.jsx";
import SubHeader from "./SubHeader.jsx";

const PIE_COLORS = ["#ffc93c", "#6d8bff", "#35d39a", "#ff5c7a", "#a78bfa"];
const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TOOLTIP_STYLE = {
  background: "rgba(20,23,38,0.96)", border: "1px solid rgba(255,255,255,0.14)",
  borderRadius: 14, fontSize: 12, boxShadow: "0 14px 34px rgba(0,0,0,0.6)",
};

function aggregate(data, len) {
  const map = {};
  const ensure = (k) => (map[k] = map[k] || { key: k, income: 0, expense: 0, sales: 0, orders: 0 });
  allIncomeEntries(data).forEach(e => { const k = e.date.slice(0, len); if (!k) return; ensure(k).income += e.amount; });
  allExpenseEntries(data).forEach(e => { const k = e.date.slice(0, len); if (!k) return; ensure(k).expense += e.amount; });
  (data.orders || []).filter(o => !o.cancelled).forEach(o => {
    const k = (o.createdAt || "").slice(0, len); if (!k) return;
    ensure(k).sales += Number(o.price) || 0;
    ensure(k).orders += 1;
  });
  return Object.values(map).sort((a, b) => a.key.localeCompare(b.key)).map(r => ({
    ...r,
    profit: r.income - r.expense,
    label: len === 7 ? THAI_MONTHS[Number(r.key.slice(5, 7)) - 1] + "/" + r.key.slice(2, 4) : r.key,
    fullLabel: len === 7 ? THAI_MONTHS[Number(r.key.slice(5, 7)) - 1] + " " + r.key.slice(0, 4) : "ปี " + r.key,
  }));
}

export default function ReportsTab({ data, custName, accName, back }) {
  const [view, setView] = useState("month");

  const monthly = useMemo(() => aggregate(data, 7), [data]);
  const yearly = useMemo(() => aggregate(data, 4), [data]);

  const incomeByAccount = useMemo(() => {
    const map = {};
    data.orders.filter(o => !o.cancelled && o.sourceAccountId && paidAmountOf(o) > 0).forEach(o => {
      const name = accName(o.sourceAccountId);
      map[name] = (map[name] || 0) + paidAmountOf(o);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data]);

  const incomeByType = useMemo(() => {
    const map = {};
    data.orders.filter(o => !o.cancelled && paidAmountOf(o) > 0).forEach(o => {
      const label = ORDER_TYPES[o.type].short;
      map[label] = (map[label] || 0) + paidAmountOf(o);
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [data]);

  const topCustomers = useMemo(() => {
    const map = {};
    data.orders.filter(o => !o.cancelled && paidAmountOf(o) > 0).forEach(o => {
      map[o.customerId] = (map[o.customerId] || 0) + paidAmountOf(o);
    });
    return Object.entries(map).map(([id, amount]) => ({ name: custName(id), amount })).sort((a, b) => b.amount - a.amount).slice(0, 5);
  }, [data]);

  const isMonth = view === "month";
  const rows = isMonth ? monthly : yearly;
  const chartData = (isMonth ? monthly : yearly).slice(isMonth ? -12 : -6);
  const money = (v) => "฿" + fmtMoney(v);

  const best = rows.reduce((a, b) => (b.profit > (a?.profit ?? -Infinity) ? b : a), null);
  const worst = rows.reduce((a, b) => (b.profit < (a?.profit ?? Infinity) ? b : a), null);
  const totalIncome = rows.reduce((s, r) => s + r.income, 0);
  const totalExpense = rows.reduce((s, r) => s + r.expense, 0);
  const totalSales = rows.reduce((s, r) => s + r.sales, 0);

  return (
    <div>
      <SubHeader title="รายงาน" back={back} />

      {/* สลับมุมมอง */}
      <div className="pgs-seg">
        {[{ k: "month", l: "รายเดือน" }, { k: "year", l: "รายปี" }].map(t => (
          <button key={t.k} className={view === t.k ? "on" : ""} onClick={() => setView(t.k)}>{t.l}</button>
        ))}
      </div>

      {/* KPI */}
      <div className="pgs-kpis">
        {[
          { k: "รายรับที่ได้รับจริง", v: money(totalIncome), c: "var(--green)" },
          { k: "รายจ่ายสะสม", v: money(totalExpense), c: "var(--red)" },
          { k: "กำไรรวม", v: money(totalIncome - totalExpense), c: totalIncome - totalExpense >= 0 ? "var(--green)" : "var(--red)" },
          { k: "ยอดขายรวม", v: money(totalSales), c: "var(--yellow)" },
        ].map(x => (
          <div key={x.k} className="pgs-kpi">
            <div className="pgs-kpi-k">{x.k}</div>
            <div className="pgs-kpi-v" style={{ color: x.c }}>{x.v}</div>
          </div>
        ))}
      </div>

      {/* กราฟ */}
      <div className="pgs-sectiontitle">{isMonth ? "รายรับ-รายจ่าย 12 เดือนล่าสุด" : "รายรับ-รายจ่ายรายปี"}</div>
      <div className="pgs-card" style={{ height: 215, padding: 10, marginBottom: 12 }}>
        {chartData.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gInc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#7ff0c4" /><stop offset="100%" stopColor="#1fc98c" />
                </linearGradient>
                <linearGradient id="gExp" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ff9db0" /><stop offset="100%" stopColor="#ff4d6d" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#9499b8", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#9499b8", fontSize: 10 }} axisLine={false} tickLine={false} width={50} />
              <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(255,255,255,0.05)" }} formatter={(v) => "฿" + fmtMoney(v)} />
              <Bar dataKey="income" fill="url(#gInc)" radius={[6, 6, 0, 0]} name="รายรับ" maxBarSize={20} />
              <Bar dataKey="expense" fill="url(#gExp)" radius={[6, 6, 0, 0]} name="รายจ่าย" maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* จุดสังเกต + โดนัท */}
      <div className="pgs-2col" style={{ marginBottom: 12 }}>
        <div className="pgs-card" style={{ padding: 13, borderColor: "rgba(53,211,154,0.28)" }}>
          <div className="pgs-kpi-k">ดีที่สุด</div>
          <div style={{ fontSize: 12.5, fontWeight: 700, margin: "3px 0" }}>{best?.fullLabel || "-"}</div>
          <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--green)" }}>{money(best?.profit || 0)}</div>
        </div>
        <div className="pgs-card" style={{ padding: 13, borderColor: "rgba(255,92,122,0.28)" }}>
          <div className="pgs-kpi-k">แย่ที่สุด</div>
          <div style={{ fontSize: 12.5, fontWeight: 700, margin: "3px 0" }}>{worst?.fullLabel || "-"}</div>
          <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--red)" }}>{money(worst?.profit || 0)}</div>
        </div>
      </div>

      <div className="pgs-sectiontitle">รายได้แยกตามไอดี</div>
      <div className="pgs-card" style={{ padding: 8, marginBottom: 12 }}>
        {incomeByAccount.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
          <div style={{ height: 195 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={incomeByAccount} dataKey="value" nameKey="name" innerRadius={46} outerRadius={76} paddingAngle={3} stroke="rgba(0,0,0,0.3)" strokeWidth={2}>
                  {incomeByAccount.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => "฿" + fmtMoney(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* ตาราง */}
      <div className="pgs-sectiontitle">{isMonth ? "ยอดแยกรายเดือน" : "ยอดแยกรายปี"}</div>
      <div className="pgs-table" style={{ marginBottom: 12, overflowX: "auto" }}>
        <div style={{ minWidth: 360 }}>
          <div className="pgs-tr pgs-th">
            <span style={{ flex: 1 }}>{isMonth ? "เดือน" : "ปี"}</span>
            <span style={{ width: 64, textAlign: "right" }}>ยอดขาย</span>
            <span style={{ width: 64, textAlign: "right" }}>รายรับ</span>
            <span style={{ width: 64, textAlign: "right" }}>รายจ่าย</span>
            <span style={{ width: 70, textAlign: "right" }}>กำไร</span>
            <span style={{ width: 32, textAlign: "right" }}>ออ.</span>
          </div>
          {rows.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : rows.slice().reverse().map(r => (
            <div key={r.key} className="pgs-tr">
              <span style={{ flex: 1, fontWeight: 700 }}>{r.fullLabel}</span>
              <span className="pgs-mono" style={{ width: 64, textAlign: "right", color: "var(--yellow)" }}>{fmtMoney(r.sales)}</span>
              <span className="pgs-mono" style={{ width: 64, textAlign: "right", color: "var(--green)" }}>{fmtMoney(r.income)}</span>
              <span className="pgs-mono" style={{ width: 64, textAlign: "right", color: "var(--red)" }}>{fmtMoney(r.expense)}</span>
              <span className="pgs-mono" style={{ width: 70, textAlign: "right", fontWeight: 800, color: r.profit >= 0 ? "var(--green)" : "var(--red)" }}>{fmtMoney(r.profit)}</span>
              <span className="pgs-mono" style={{ width: 32, textAlign: "right", color: "var(--muted)" }}>{r.orders}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pgs-card" style={{ padding: 13, fontSize: 10.5, color: "var(--muted)", lineHeight: 1.8, marginBottom: 12 }}>
        <b style={{ color: "var(--green)" }}>รายรับ</b> นับตาม <b style={{ color: "var(--text)" }}>วันที่ได้รับเงินจริง</b> — ลูกค้ามาจ่ายส่วนที่ค้างเดือนไหน เงินเข้าเดือนนั้น<br />
        <b style={{ color: "var(--yellow)" }}>ยอดขาย</b> นับตามวันที่สร้างออเดอร์ (ยังไม่รับเงินก็ขึ้นเดือนที่ขาย)<br />
        ยอดค้างชำระที่ยังไม่ได้รับ จะไม่ถูกนับเป็นรายรับ
      </div>

      <div className="pgs-sectiontitle">รายได้แยกตามประเภทบริการ</div>
      <div className="pgs-card" style={{ padding: 13, marginBottom: 12 }}>
        {incomeByType.map((t, i) => (
          <div key={t.name} className="pgs-row" style={{ marginBottom: 9 }}>
            <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: PIE_COLORS[i % PIE_COLORS.length] }} />
              {t.name}
            </span>
            <span className="pgs-mono" style={{ fontSize: 12.5, fontWeight: 800 }}>{money(t.value)}</span>
          </div>
        ))}
        {incomeByType.length === 0 && <EmptyState text="ยังไม่มีข้อมูล" />}
      </div>

      <div className="pgs-sectiontitle">ลูกค้าใช้จ่ายสูงสุด</div>
      <div className="pgs-card" style={{ padding: 13 }}>
        {topCustomers.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : topCustomers.map((c, i) => (
          <div key={c.name} className="pgs-row" style={{ padding: "6px 0" }}>
            <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 9 }}>
              <span style={{
                width: 21, height: 21, borderRadius: 8, display: "grid", placeItems: "center",
                fontSize: 10, fontWeight: 800,
                background: i === 0 ? "rgba(255,201,60,0.18)" : "rgba(255,255,255,0.06)",
                color: i === 0 ? "var(--yellow)" : "var(--muted)",
              }}>{i + 1}</span>
              {c.name}
            </span>
            <span className="pgs-mono" style={{ fontSize: 12.5, fontWeight: 800, color: "var(--green)" }}>{money(c.amount)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
