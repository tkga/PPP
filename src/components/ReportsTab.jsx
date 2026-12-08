import { useMemo, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid,
} from "recharts";
import { ORDER_TYPES } from "../constants.js";
import { fmtMoney } from "../utils.js";
import { allIncomeEntries, allExpenseEntries, paidAmountOf } from "../payments.js";
import EmptyState from "./EmptyState.jsx";
import SubHeader from "./SubHeader.jsx";

const PIE_COLORS = ["#ffc93c", "#5b8cff", "#2fd39a", "#ff5c7a", "#a78bfa"];
const THAI_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const TOOLTIP = {
  background: "rgba(18,24,41,0.97)", border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 12, fontSize: 12, boxShadow: "0 12px 30px rgba(0,0,0,.5)",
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
    label: len === 7 ? THAI_MONTHS[Number(r.key.slice(5, 7)) - 1] : "ปี " + r.key,
    fullLabel: len === 7 ? THAI_MONTHS[Number(r.key.slice(5, 7)) - 1] + " " + r.key.slice(0, 4) : "ปี " + r.key,
  }));
}

export default function ReportsTab({ data, custName, accName, back, hideTitle, monthKey }) {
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
    return Object.entries(map).map(([id, amount]) => ({ name: custName(id), amount })).sort((a, b) => b.amount - a.amount).slice(0, 8);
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
  const selected = rows.find(r => r.key === monthKey) || null;

  return (
    <div>
      {!hideTitle && <SubHeader title="รายงาน" back={back} />}

      <div className="dk-seg" style={{ marginBottom: 16 }}>
        {[{ k: "month", l: "รายเดือน" }, { k: "year", l: "รายปี" }].map(t => (
          <button key={t.k} className={view === t.k ? "on" : ""} onClick={() => setView(t.k)}>{t.l}</button>
        ))}
      </div>

      <div className="dk-grid4" style={{ marginBottom: 16 }}>
        <div className="dk-kpi">
          <div className="dk-kpi-k">รายรับที่ได้รับจริง</div>
          <div className="dk-kpi-v" style={{ color: "var(--green)" }}>{money(totalIncome)}</div>
        </div>
        <div className="dk-kpi">
          <div className="dk-kpi-k">รายจ่ายสะสม</div>
          <div className="dk-kpi-v" style={{ color: "var(--red)" }}>{money(totalExpense)}</div>
        </div>
        <div className="dk-kpi">
          <div className="dk-kpi-k">กำไรรวม</div>
          <div className="dk-kpi-v" style={{ color: totalIncome - totalExpense >= 0 ? "var(--green)" : "var(--red)" }}>{money(totalIncome - totalExpense)}</div>
        </div>
        <div className="dk-kpi">
          <div className="dk-kpi-k">ยอดขายรวม</div>
          <div className="dk-kpi-v" style={{ color: "var(--yellow)" }}>{money(totalSales)}</div>
        </div>
      </div>

      <div className="dk-grid2">
        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">{isMonth ? "รายรับ-รายจ่าย 12 เดือนล่าสุด" : "รายรับ-รายจ่ายรายปี"}</div>
              <div className="dk-panel-s">รายรับนับตามวันที่ได้รับเงินจริง</div>
            </div>
          </div>
          <div style={{ height: 250 }}>
            {chartData.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rpInc" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#7ff0c4" /><stop offset="100%" stopColor="#2fd39a" />
                    </linearGradient>
                    <linearGradient id="rpExp" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ff9db0" /><stop offset="100%" stopColor="#ff5c7a" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,.06)" vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: "#8b93b0", fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: "#8b93b0", fontSize: 10 }} axisLine={false} tickLine={false} width={54} />
                  <Tooltip contentStyle={TOOLTIP} cursor={{ fill: "rgba(255,255,255,.05)" }} formatter={(v) => "฿" + fmtMoney(v)} />
                  <Bar dataKey="income" fill="url(#rpInc)" radius={[5, 5, 0, 0]} name="รายรับ" maxBarSize={20} />
                  <Bar dataKey="expense" fill="url(#rpExp)" radius={[5, 5, 0, 0]} name="รายจ่าย" maxBarSize={20} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">รายได้แยกตามไอดี</div>
              <div className="dk-panel-s">แจกแจงรายรับตามไอดีต้นทาง</div>
            </div>
          </div>
          {incomeByAccount.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
            <div style={{ height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={incomeByAccount} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3} stroke="rgba(0,0,0,.3)" strokeWidth={2}>
                    {incomeByAccount.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP} formatter={(v) => "฿" + fmtMoney(v)} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          {rows.length > 0 && (
            <div style={{ marginTop: 14, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div style={{ padding: 12, borderRadius: 13, border: "1px solid rgba(47,211,154,.28)", background: "rgba(47,211,154,.06)" }}>
                <div className="dk-kpi-k">ดีที่สุด</div>
                <div style={{ fontSize: 12.5, fontWeight: 700, margin: "3px 0" }}>{best?.fullLabel || "-"}</div>
                <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--green)" }}>{money(best?.profit || 0)}</div>
              </div>
              <div style={{ padding: 12, borderRadius: 13, border: "1px solid rgba(255,92,122,.28)", background: "rgba(255,92,122,.06)" }}>
                <div className="dk-kpi-k">แย่ที่สุด</div>
                <div style={{ fontSize: 12.5, fontWeight: 700, margin: "3px 0" }}>{worst?.fullLabel || "-"}</div>
                <div className="pgs-mono" style={{ fontSize: 16, fontWeight: 800, color: "var(--red)" }}>{money(worst?.profit || 0)}</div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="dk-panel" style={{ marginTop: 16 }}>
        <div className="dk-panel-h">
          <div>
            <div className="dk-panel-t">{isMonth ? "ยอดแยกรายเดือน" : "ยอดแยกรายปี"}</div>
            <div className="dk-panel-s">รายรับ = เงินที่ได้รับจริง · ยอดขาย = วันที่สร้างออเดอร์</div>
          </div>
        </div>
        <div className="dk-tbl" style={{ overflowX: "auto" }}>
          <div style={{ minWidth: 380 }}>
            <div className="dk-tr dk-th">
              <span style={{ flex: 1 }}>{isMonth ? "เดือน" : "ปี"}</span>
              <span style={{ width: 70, textAlign: "right" }}>ยอดขาย</span>
              <span style={{ width: 70, textAlign: "right" }}>รายรับ</span>
              <span style={{ width: 70, textAlign: "right" }}>รายจ่าย</span>
              <span style={{ width: 76, textAlign: "right" }}>กำไร</span>
              <span style={{ width: 36, textAlign: "right" }}>ออ.</span>
            </div>
            {rows.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : rows.slice().reverse().map(r => (
              <div key={r.key} className="dk-tr" style={r.key === monthKey ? { background: "rgba(255,201,60,.07)" } : undefined}>
                <span style={{ flex: 1, fontWeight: 700 }}>{r.fullLabel}</span>
                <span className="pgs-mono" style={{ width: 70, textAlign: "right", color: "var(--yellow)" }}>{fmtMoney(r.sales)}</span>
                <span className="pgs-mono" style={{ width: 70, textAlign: "right", color: "var(--green)" }}>{fmtMoney(r.income)}</span>
                <span className="pgs-mono" style={{ width: 70, textAlign: "right", color: "var(--red)" }}>{fmtMoney(r.expense)}</span>
                <span className="pgs-mono" style={{ width: 76, textAlign: "right", fontWeight: 800, color: r.profit >= 0 ? "var(--green)" : "var(--red)" }}>{fmtMoney(r.profit)}</span>
                <span className="pgs-mono" style={{ width: 36, textAlign: "right", color: "var(--muted)" }}>{r.orders}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="dk-grid2" style={{ marginTop: 16 }}>
        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">รายได้แยกตามประเภทบริการ</div>
              <div className="dk-panel-s">สัดส่วนรายรับแต่ละแบบ</div>
            </div>
          </div>
          {incomeByType.length === 0 ? <EmptyState text="ยังไม่มีข้อมูล" /> : (
            <div className="dk-list">
              {incomeByType.map((t, i) => (
                <div key={t.name} className="dk-li">
                  <span style={{ width: 9, height: 9, borderRadius: "50%", background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  <span style={{ flex: 1, fontSize: 12.5 }}>{t.name}</span>
                  <span className="pgs-mono" style={{ fontSize: 12.5, fontWeight: 800 }}>{money(t.value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">ลูกค้าใช้จ่ายสูงสุด</div>
              <div className="dk-panel-s">8 อันดับแรก</div>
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

      <div className="dk-panel" style={{ marginTop: 16, fontSize: 11, color: "var(--muted)", lineHeight: 1.9 }}>
        <b style={{ color: "var(--green)" }}>รายรับ</b> นับตาม <b style={{ color: "var(--text)" }}>วันที่ได้รับเงินจริง</b> — ลูกค้ามาจ่ายส่วนที่ค้างเดือนไหน เงินเข้าเดือนนั้น<br />
        <b style={{ color: "var(--yellow)" }}>ยอดขาย</b> นับตามวันที่สร้างออเดอร์ (ยังไม่รับเงินก็ขึ้นเดือนที่ขาย)<br />
        ยอดค้างชำระที่ยังไม่ได้รับ จะไม่ถูกนับเป็นรายรับ
      </div>
    </div>
  );
}
