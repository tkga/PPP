import { useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  CartesianGrid,
} from "recharts";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney } from "../utils.js";
import EmptyState from "./EmptyState.jsx";
import SubHeader from "./SubHeader.jsx";

const PIE_COLORS = ["#ffcb05", "#4d68e0", "#33c481", "#ff5470", "#8b8da6"];
const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const TOOLTIP_STYLE = { background: "#1b1d2a", border: "1px solid #2c2f42", borderRadius: 10, fontSize: 12 };

// รวมรายการเงินทั้งหมดให้อยู่รูปแบบเดียวกัน เพื่อแยกตามเดือน/ปีได้ง่าย
function buildTx(data) {
  const tx = [];
  data.orders.filter(o => !o.cancelled).forEach(o => {
    const date = (o.paidDate || o.createdAt || "").slice(0, 10);
    const amt = o.paymentStatus === "paid" ? Number(o.price) || 0
      : o.paymentStatus === "partial" ? Number(o.paidAmount) || 0 : 0;
    if (date) tx.push({ date, income: amt, expense: 0 });
  });
  data.manualTx.forEach(t => {
    const date = (t.date || "").slice(0, 10);
    if (!date) return;
    tx.push({
      date,
      income: t.type === "income" ? Number(t.amount) || 0 : 0,
      expense: t.type === "expense" ? Number(t.amount) || 0 : 0,
    });
  });
  data.investmentHistory.forEach(h => {
    const date = (h.date || "").slice(0, 10);
    if (!date) return;
    tx.push({ date, income: 0, expense: Number(h.amount) || 0 });
  });
  return tx;
}

export default function ReportsTab({ data, custName, accName, back }) {
  const [view, setView] = useState("month");

  // ---- สรุปรายเดือน ----
  const monthly = useMemo(() => {
    const map = {};
    const ensure = (k) => (map[k] = map[k] || { key: k, income: 0, expense: 0, orders: 0 });
    buildTx(data).forEach(t => {
      const m = t.date.slice(0, 7);
      if (!m) return;
      const e = ensure(m);
      e.income += t.income;
      e.expense += t.expense;
    });
    data.orders.filter(o => !o.cancelled).forEach(o => {
      const m = (o.createdAt || "").slice(0, 7);
      if (!m) return;
      ensure(m).orders += 1;
    });
    return Object.values(map)
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(m => ({
        ...m,
        profit: m.income - m.expense,
        label: THAI_MONTHS[Number(m.key.slice(5, 7)) - 1] + "/" + m.key.slice(2, 4),
        fullLabel: THAI_MONTHS[Number(m.key.slice(5, 7)) - 1] + " " + m.key.slice(0, 4),
      }));
  }, [data]);

  // ---- สรุปรายปี ----
  const yearly = useMemo(() => {
    const map = {};
    const ensure = (k) => (map[k] = map[k] || { key: k, income: 0, expense: 0, orders: 0 });
    buildTx(data).forEach(t => {
      const y = t.date.slice(0, 4);
      if (!y) return;
      const e = ensure(y);
      e.income += t.income;
      e.expense += t.expense;
    });
    data.orders.filter(o => !o.cancelled).forEach(o => {
      const y = (o.createdAt || "").slice(0, 4);
      if (!y) return;
      ensure(y).orders += 1;
    });
    return Object.values(map)
      .sort((a, b) => a.key.localeCompare(b.key))
      .map(y => ({ ...y, profit: y.income - y.expense, label: y.key, fullLabel: "ปี " + y.key }));
  }, [data]);

  const paidAmountOf = (o) => o.paymentStatus === "paid" ? Number(o.price || 0) : (o.paymentStatus === "partial" ? Number(o.paidAmount || 0) : 0);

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

  // เดือน/ปีที่ทำกำไรดีที่สุดและแย่ที่สุด
  const best = rows.reduce((a, b) => (b.profit > (a?.profit ?? -Infinity) ? b : a), null);
  const worst = rows.reduce((a, b) => (b.profit < (a?.profit ?? Infinity) ? b : a), null);
  const totalIncome = rows.reduce((s, r) => s + r.income, 0);
  const totalExpense = rows.reduce((s, r) => s + r.expense, 0);

  return (
    <div>
      <SubHeader title="รายงาน" back={back} />

      {/* สลับ รายเดือน / รายปี */}
      <div style={{ display: "flex", gap: 6, marginBottom: 14, background: "rgba(255,255,255,0.05)", padding: 4, borderRadius: 12 }}>
        {[{ k: "month", l: "รายเดือน" }, { k: "year", l: "รายปี" }].map(t => (
          <button
            key={t.k}
            onClick={() => setView(t.k)}
            style={{
              flex: 1, padding: "9px 0", borderRadius: 9, border: "none", cursor: "pointer",
              fontSize: 12, fontWeight: 700,
              background: view === t.k ? "var(--yellow)" : "transparent",
              color: view === t.k ? "#1b1d2a" : "var(--muted)",
            }}
          >{t.l}</button>
        ))}
      </div>

      {/* สรุปรวม */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div className="pgs-card" style={{ padding: 12 }}>
          <div style={{ fontSize: 10, color: "var(--muted)" }}>รายรับสะสม</div>
          <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--green)" }}>{money(totalIncome)}</div>
        </div>
        <div className="pgs-card" style={{ padding: 12 }}>
          <div style={{ fontSize: 10, color: "var(--muted)" }}>รายจ่ายสะสม</div>
          <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--red)" }}>{money(totalExpense)}</div>
        </div>
        <div className="pgs-card" style={{ padding: 12 }}>
          <div style={{ fontSize: 10, color: "var(--muted)" }}>กำไรรวม</div>
          <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: totalIncome - totalExpense >= 0 ? "var(--green)" : "var(--red)" }}>{money(totalIncome - totalExpense)}</div>
        </div>
        <div className="pgs-card" style={{ padding: 12 }}>
          <div style={{ fontSize: 10, color: "var(--muted)" }}>ออเดอร์รวม</div>
          <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--yellow)" }}>{rows.reduce((s, r) => s + r.orders, 0)}</div>
        </div>
      </div>

      {/* กราฟ */}
      <div className="pgs-sectiontitle">{isMonth ? "รายรับ-รายจ่าย 12 เดือนล่าสุด" : "รายรับ-รายจ่ายรายปี"}</div>
      <div className="pgs-card" style={{ marginBottom: 16, height: 200 }}>
        {chartData.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2c2f42" vertical={false} />
              <XAxis dataKey="label" tick={{ fill: "#8b8da6", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#8b8da6", fontSize: 10 }} axisLine={false} tickLine={false} width={46} />
              <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => "฿" + fmtMoney(v)} />
              <Bar dataKey="income" fill="#33c481" radius={[4, 4, 0, 0]} name="รายรับ" />
              <Bar dataKey="expense" fill="#ff5470" radius={[4, 4, 0, 0]} name="รายจ่าย" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ตารางยอดแยกแต่ละเดือน / แต่ละปี */}
      <div className="pgs-sectiontitle">{isMonth ? "ยอดแยกรายเดือน" : "ยอดแยกรายปี"}</div>
      <div className="pgs-card" style={{ marginBottom: 16, padding: "2px 12px 10px" }}>
        <div className="pgs-row" style={{ fontSize: 10, color: "var(--muted)", padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <span style={{ flex: 1 }}>{isMonth ? "เดือน" : "ปี"}</span>
          <span style={{ width: 74, textAlign: "right" }}>รายรับ</span>
          <span style={{ width: 74, textAlign: "right" }}>รายจ่าย</span>
          <span style={{ width: 74, textAlign: "right" }}>กำไร</span>
          <span style={{ width: 38, textAlign: "right" }}>ออ.</span>
        </div>
        {rows.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : rows.slice().reverse().map(r => (
          <div key={r.key} className="pgs-row" style={{ padding: "9px 0", borderBottom: "1px solid rgba(255,255,255,0.05)", fontSize: 12 }}>
            <span style={{ flex: 1, fontWeight: 600 }}>{r.fullLabel}</span>
            <span className="pgs-mono" style={{ width: 74, textAlign: "right", color: "var(--green)" }}>{fmtMoney(r.income)}</span>
            <span className="pgs-mono" style={{ width: 74, textAlign: "right", color: "var(--red)" }}>{fmtMoney(r.expense)}</span>
            <span className="pgs-mono" style={{ width: 74, textAlign: "right", fontWeight: 700, color: r.profit >= 0 ? "var(--green)" : "var(--red)" }}>{fmtMoney(r.profit)}</span>
            <span className="pgs-mono" style={{ width: 38, textAlign: "right", color: "var(--muted)" }}>{r.orders}</span>
          </div>
        ))}
      </div>

      {(best || worst) && rows.length > 0 && (
        <>
          <div className="pgs-sectiontitle">จุดสังเกต</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div className="pgs-card" style={{ padding: 12, borderColor: "rgba(51,196,129,0.4)" }}>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>ดีที่สุด</div>
              <div style={{ fontSize: 12, fontWeight: 700, margin: "4px 0" }}>{best?.fullLabel || "-"}</div>
              <div className="pgs-mono" style={{ fontSize: 15, fontWeight: 800, color: "var(--green)" }}>{money(best?.profit || 0)}</div>
            </div>
            <div className="pgs-card" style={{ padding: 12, borderColor: "rgba(255,84,112,0.4)" }}>
              <div style={{ fontSize: 10, color: "var(--muted)" }}>แย่ที่สุด</div>
              <div style={{ fontSize: 12, fontWeight: 700, margin: "4px 0" }}>{worst?.fullLabel || "-"}</div>
              <div className="pgs-mono" style={{ fontSize: 15, fontWeight: 800, color: "var(--red)" }}>{money(worst?.profit || 0)}</div>
            </div>
          </div>
        </>
      )}

      <div className="pgs-sectiontitle">รายได้แยกตามไอดี</div>
      <div className="pgs-card" style={{ marginBottom: 16 }}>
        {incomeByAccount.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
          <div style={{ height: 180 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={incomeByAccount} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70} paddingAngle={2}>
                  {incomeByAccount.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={TOOLTIP_STYLE} formatter={(v) => "฿" + fmtMoney(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="pgs-sectiontitle">รายได้แยกตามประเภทบริการ</div>
      <div className="pgs-card" style={{ marginBottom: 16 }}>
        {incomeByType.map((t, i) => (
          <div key={t.name} className="pgs-row" style={{ marginBottom: 8 }}>
            <span style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}><span style={{ width: 8, height: 8, borderRadius: "50%", background: PIE_COLORS[i % PIE_COLORS.length], display: "inline-block" }} />{t.name}</span>
            <span className="pgs-mono" style={{ fontSize: 12, fontWeight: 700 }}>{money(t.value)}</span>
          </div>
        ))}
        {incomeByType.length === 0 && <EmptyState text="ยังไม่มีข้อมูล" />}
      </div>

      <div className="pgs-sectiontitle">ลูกค้าใช้จ่ายสูงสุด</div>
      <div className="pgs-card">
        {topCustomers.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : topCustomers.map((c, i) => (
          <div key={c.name} className="pgs-row" style={{ padding: "6px 0" }}>
            <span style={{ fontSize: 12 }}>#{i + 1} {c.name}</span>
            <span className="pgs-mono" style={{ fontSize: 12, fontWeight: 700, color: "var(--green)" }}>{money(c.amount)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
