import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid,
} from "recharts";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney } from "../utils.js";
import { allIncomeEntries, allExpenseEntries, paidAmountOf } from "../payments.js";
import EmptyState from "./EmptyState.jsx";
import SubHeader from "./SubHeader.jsx";

const PIE_COLORS = ["#ffcb05", "#4d68e0", "#33c481", "#ff5470", "#8b8da6"];
const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TOOLTIP_STYLE = { background: "#1b1d2a", border: "1px solid #2c2f42", borderRadius: 12, fontSize: 12, boxShadow: "0 8px 24px rgba(0,0,0,.45)" };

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

      {/* สลับ รายเดือน / รายปี */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14, background: "rgba(255,255,255,0.05)", padding: 4, borderRadius: 12, border: "1px solid rgba(255,255,255,0.06)" }}>
        {[{ k: "month", l: "รายเดือน" }, { k: "year", l: "รายปี" }].map(t => (
          <button
            key={t.k}
            onClick={() => setView(t.k)}
            style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", cursor: "pointer",
              fontSize: 12, fontWeight: 700,
              background: view === t.k ? "var(--yellow)" : "transparent",
              color: view === t.k ? "#1b1d2a" : "var(--muted)",
              boxShadow: view === t.k ? "0 5px 16px rgba(255,203,5,.28)" : "none",
              transition: "all .18s ease",
            }}
          >{t.l}</button>
        ))}
      </div>

      {/* สรุปรวม */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        {[
          { l: "รายรับที่ได้รับจริง", v: money(totalIncome), c: "var(--green)" },
          { l: "รายจ่ายสะสม", v: money(totalExpense), c: "var(--red)" },
          { l: "กำไรรวม", v: money(totalIncome - totalExpense), c: totalIncome - totalExpense >= 0 ? "var(--green)" : "var(--red)" },
          { l: "ยอดขายรวม", v: money(totalSales), c: "var(--yellow)" },
        ].map((k, i) => (
          <div key={k.l} className="pgs-card pgs-anim-in" style={{ padding: 12, animationDelay: `${i * 40}ms` }}>
            <div style={{ fontSize: 10, color: "var(--muted)" }}>{k.l}</div>
            <div className="pgs-mono" style={{ fontSize: 17, fontWeight: 800, color: k.c, marginTop: 3 }}>{k.v}</div>
          </div>
        ))}
      </div>

      <div className="pgs-cols">
        <div>
          <div className="pgs-sectiontitle">{isMonth ? "รายรับ-รายจ่าย 12 เดือนล่าสุด" : "รายรับ-รายจ่ายรายปี"}</div>
          <div className="pgs-card pgs-anim-in" style={{ marginBottom: 10, height: 210, padding: 8 }}>
            {chartData.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 4, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="gradIncome" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#5fe9ab" />
                      <stop offset="100%" stopColor="#33c481" />
                    </linearGradient>
                    <linearGradient id="gradExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff8fa1" />
                      <stop offset="100%" stopColor="#ff5470" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#8b8da6", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#8b8da6", fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "rgba(255,255,255,0.04)" }} formatter={(v) => "฿" + fmtMoney(v)} />
                  <Bar dataKey="income" fill="url(#gradIncome)" radius={[6, 6, 0, 0]} name="รายรับ" maxBarSize={18} />
                  <Bar dataKey="expense" fill="url(#gradExpense)" radius={[6, 6, 0, 0]} name="รายจ่าย" maxBarSize={18} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
          <div className="pgs-card" style={{ padding: 12, fontSize: 10, color: "var(--muted)", lineHeight: 1.7, marginBottom: 14 }}>
            • <b style={{ color: "var(--green)" }}>รายรับ</b> นับตาม <b>วันที่ได้รับเงินจริง</b> — ลูกค้ามาจ่ายส่วนที่ค้างเดือนไหน เงินเข้าเดือนนั้น<br />
            • <b style={{ color: "var(--yellow)" }}>ยอดขาย</b> นับตามวันที่สร้างออเดอร์ (ยังไม่รับเงินก็ขึ้นเดือนที่ขาย)<br />
            • ยอดค้างชำระที่ยังไม่ได้รับ จะไม่ถูกนับเป็นรายรับ
          </div>
        </div>

        <div>
          {rows.length > 0 && (
            <>
              <div className="pgs-sectiontitle">จุดสังเกต</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
                <div className="pgs-card pgs-anim-in" style={{ padding: 12, borderColor: "rgba(51,196,129,0.4)" }}>
                  <div style={{ fontSize: 10, color: "var(--muted)" }}>ดีที่สุด</div>
                  <div style={{ fontSize: 12, fontWeight: 700, margin: "4px 0" }}>{best?.fullLabel || "-"}</div>
                  <div className="pgs-mono" style={{ fontSize: 15, fontWeight: 800, color: "var(--green)" }}>{money(best?.profit || 0)}</div>
                </div>
                <div className="pgs-card pgs-anim-in" style={{ padding: 12, borderColor: "rgba(255,84,112,0.4)" }}>
                  <div style={{ fontSize: 10, color: "var(--muted)" }}>แย่ที่สุด</div>
                  <div style={{ fontSize: 12, fontWeight: 700, margin: "4px 0" }}>{worst?.fullLabel || "-"}</div>
                  <div className="pgs-mono" style={{ fontSize: 15, fontWeight: 800, color: "var(--red)" }}>{money(worst?.profit || 0)}</div>
                </div>
              </div>
            </>
          )}

          <div className="pgs-sectiontitle">รายได้แยกตามไอดี</div>
          <div className="pgs-card pgs-anim-in" style={{ marginBottom: 14 }}>
            {incomeByAccount.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
              <div style={{ height: 190 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={incomeByAccount} dataKey="value" nameKey="name" innerRadius={44} outerRadius={74} paddingAngle={3} stroke="rgba(0,0,0,.25)" strokeWidth={2}>
                      {incomeByAccount.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => "฿" + fmtMoney(v)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ตารางยอดแยกแต่ละเดือน / แต่ละปี */}
      <div className="pgs-sectiontitle">{isMonth ? "ยอดแยกรายเดือน" : "ยอดแยกรายปี"}</div>
      <div className="pgs-card" style={{ marginBottom: 16, padding: "4px 12px 12px", overflowX: "auto" }}>
        <div style={{ minWidth: 360 }}>
          <div className="pgs-row" style={{ fontSize: 10, color: "var(--muted)", padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
            <span style={{ flex: 1 }}>{isMonth ? "เดือน" : "ปี"}</span>
            <span style={{ width: 62, textAlign: "right" }}>ยอดขาย</span>
            <span style={{ width: 62, textAlign: "right" }}>รายรับ</span>
            <span style={{ width: 62, textAlign: "right" }}>รายจ่าย</span>
            <span style={{ width: 68, textAlign: "right" }}>กำไร</span>
            <span style={{ width: 32, textAlign: "right" }}>ออ.</span>
          </div>
          {rows.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : rows.slice().reverse().map((r, idx) => (
            <div key={r.key} className="pgs-row" style={{ padding: "10px 0", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: 11, background: idx % 2 ? "rgba(255,255,255,0.018)" : "transparent", borderRadius: 8 }}>
              <span style={{ flex: 1, fontWeight: 700 }}>{r.fullLabel}</span>
              <span className="pgs-mono" style={{ width: 62, textAlign: "right", color: "var(--yellow)" }}>{fmtMoney(r.sales)}</span>
              <span className="pgs-mono" style={{ width: 62, textAlign: "right", color: "var(--green)" }}>{fmtMoney(r.income)}</span>
              <span className="pgs-mono" style={{ width: 62, textAlign: "right", color: "var(--red)" }}>{fmtMoney(r.expense)}</span>
              <span className="pgs-mono" style={{ width: 68, textAlign: "right", fontWeight: 800, color: r.profit >= 0 ? "var(--green)" : "var(--red)" }}>{fmtMoney(r.profit)}</span>
              <span className="pgs-mono" style={{ width: 32, textAlign: "right", color: "var(--muted)" }}>{r.orders}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pgs-sectiontitle">รายได้แยกตามประเภทบริการ</div>
      <div className="pgs-card" style={{ marginBottom: 16 }}>
        {incomeByType.map((t, i) => (
          <div key={t.name} className="pgs-row" style={{ marginBottom: 9 }}>
            <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 7 }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: PIE_COLORS[i % PIE_COLORS.length], display: "inline-block" }} />{t.name}
            </span>
            <span className="pgs-mono" style={{ fontSize: 12, fontWeight: 800 }}>{money(t.value)}</span>
          </div>
        ))}
        {incomeByType.length === 0 && <EmptyState text="ยังไม่มีข้อมูล" />}
      </div>

      <div className="pgs-sectiontitle">ลูกค้าใช้จ่ายสูงสุด</div>
      <div className="pgs-card">
        {topCustomers.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : topCustomers.map((c, i) => (
          <div key={c.name} className="pgs-row" style={{ padding: "7px 0" }}>
            <span style={{ fontSize: 12 }}>
              <span style={{ display: "inline-grid", placeItems: "center", width: 20, height: 20, borderRadius: 7, background: i === 0 ? "rgba(255,203,5,.18)" : "rgba(255,255,255,.06)", color: i === 0 ? "var(--yellow)" : "var(--muted)", fontSize: 10, fontWeight: 800, marginRight: 8 }}>{i + 1}</span>
              {c.name}
            </span>
            <span className="pgs-mono" style={{ fontSize: 12, fontWeight: 800, color: "var(--green)" }}>{money(c.amount)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
