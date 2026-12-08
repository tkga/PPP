import { useMemo, useState } from "react";
import {
  TrendingUp, TrendingDown, Coins, Plus, Trash2, Wallet,
  ArrowDownLeft, ArrowUpRight, CreditCard, Info,
} from "lucide-react";
import { INVEST_TYPES } from "../constants.js";
import { fmtMoney, fmtDate, orderBalance, todayStr } from "../utils.js";
import { paidAmountOf } from "../payments.js";
import EmptyState from "./EmptyState.jsx";
import SubHeader from "./SubHeader.jsx";

const TABS = [
  { k: "tx", l: "รายรับ-รายจ่าย" },
  { k: "invest", l: "ลงทุน" },
  { k: "debt", l: "ค้างชำระ" },
];

export default function FinanceTab({
  data, stats, custName, accName, openNew, back,
  onDeleteManual, onDeleteInvestment, openDetail, hideTitle, monthKey,
}) {
  const [tab, setTab] = useState("tx");
  const mk = monthKey || todayStr().slice(0, 7);
  const money = (v) => "฿" + fmtMoney(v);

  // ---------- สรุปเดือนที่เลือก ----------
  const month = useMemo(() => {
    const inc = data.manualTx.filter(t => t.type === "income" && (t.date || "").startsWith(mk));
    const exp = data.manualTx.filter(t => t.type === "expense" && (t.date || "").startsWith(mk));
    const invest = data.investmentHistory.filter(h => (h.date || "").startsWith(mk));
    const i = inc.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const e = exp.reduce((s, t) => s + (Number(t.amount) || 0), 0);
    const v = invest.reduce((s, h) => s + (Number(h.amount) || 0), 0);
    return {
      income: i, expense: e, profit: i - e, invest: v,
      count: inc.length + exp.length + invest.length,
    };
  }, [data.manualTx, data.investmentHistory, mk]);

  const totalInvestAll = data.investmentHistory.reduce((s, h) => s + (Number(h.amount) || 0), 0);
  const totalDue = stats.totalDue || 0;

  // ---------- รายการรายรับ-รายจ่าย ----------
  const txRows = useMemo(() => {
    const rows = (data.manualTx || []).map(t => ({
      id: t.id, kind: "tx", date: t.date || "",
      title: t.category || (t.type === "income" ? "รายรับอื่น" : "รายจ่ายอื่น"),
      sub: t.note || (t.accountId ? accName(t.accountId) : ""),
      amount: Number(t.amount) || 0, type: t.type,
    }));
    const inv = (data.investmentHistory || []).map(h => ({
      id: h.id, kind: "invest", date: h.date || "",
      title: INVEST_TYPES[h.type]?.label || "ลงทุน",
      sub: h.note || (h.accountId ? accName(h.accountId) : ""),
      amount: Number(h.amount) || 0, type: "expense",
    }));
    return [...rows, ...inv].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [data.manualTx, data.investmentHistory, accName]);

  // ---------- ค้างชำระ ----------
  const debts = useMemo(() => {
    return (data.orders || [])
      .filter(o => !o.cancelled)
      .map(o => ({
        id: o.id, code: o.code, customerId: o.customerId,
        total: Number(o.price) || 0,
        paid: paidAmountOf(o),
        due: orderBalance(o),
      }))
      .filter(d => d.due > 0)
      .sort((a, b) => b.due - a.due);
  }, [data.orders]);

  const txOnly = txRows.filter(r => r.kind === "tx");
  const investOnly = txRows.filter(r => r.kind === "invest");

  const listOf = tab === "tx" ? txOnly : tab === "invest" ? investOnly : [];

  return (
    <div>
      {!hideTitle && <SubHeader title="การเงิน" back={back} />}

      {/* ---------- สรุป ---------- */}
      <div className="dk-grid4" style={{ marginBottom: 16 }}>
        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(47,211,154,.14)" }}>
            <TrendingUp size={16} color="var(--green)" />
          </div>
          <div className="dk-kpi-k">รายรับเดือนที่เลือก</div>
          <div className="dk-kpi-v" style={{ color: "var(--green)" }}>{money(month.income)}</div>
        </div>
        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(255,92,122,.14)" }}>
            <TrendingDown size={16} color="var(--red)" />
          </div>
          <div className="dk-kpi-k">รายจ่ายเดือนที่เลือก</div>
          <div className="dk-kpi-v" style={{ color: "var(--red)" }}>{money(month.expense)}</div>
        </div>
        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(255,201,60,.14)" }}>
            <Coins size={16} color="var(--yellow)" />
          </div>
          <div className="dk-kpi-k">ลงทุนเดือนที่เลือก</div>
          <div className="dk-kpi-v" style={{ color: "var(--yellow)" }}>{money(month.invest)}</div>
          <div className="dk-kpi-d" style={{ color: "var(--muted)" }}>สะสมทั้งหมด {money(totalInvestAll)}</div>
        </div>
        <div className="dk-kpi">
          <div className="dk-kpi-ico" style={{ background: "rgba(91,140,255,.14)" }}>
            <CreditCard size={16} color="var(--blue)" />
          </div>
          <div className="dk-kpi-k">ยอดค้างชำระรวม</div>
          <div className="dk-kpi-v" style={{ color: "var(--red)" }}>{money(totalDue)}</div>
          <div className="dk-kpi-d" style={{ color: "var(--muted)" }}>{debts.length} รายการ</div>
        </div>
      </div>

      {/* ---------- ปุ่มเพิ่ม ---------- */}
      <button onClick={openNew} className="pgs-btn pgs-btn-primary pgs-btn-block" style={{ marginBottom: 16, padding: "13px 0" }}>
        <Plus size={17} /> เพิ่มรายการ (รายรับ / รายจ่าย / ลงทุน)
      </button>

      {/* ---------- แท็บ ---------- */}
      <div className="dk-seg" style={{ marginBottom: 16, display: "flex", width: "100%" }}>
        {TABS.map(t => (
          <button
            key={t.k}
            className={tab === t.k ? "on" : ""}
            onClick={() => setTab(t.k)}
            style={{ flex: 1 }}
          >{t.l}</button>
        ))}
      </div>

      {/* ---------- รายการ ---------- */}
      {tab !== "debt" && (
        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">{tab === "tx" ? "รายรับ-รายจ่าย" : "ประวัติการลงทุน"}</div>
              <div className="dk-panel-s">
                {listOf.length} รายการ · เดือนที่เลือก {money(tab === "tx" ? month.income - month.expense : month.invest)}
              </div>
            </div>
          </div>
          {listOf.length === 0 ? <EmptyState text="ยังไม่มีรายการ" /> : (
            <div className="dk-list">
              {listOf.map(r => (
                <div key={r.id} className="dk-li">
                  <div className="dk-li-ico" style={{
                    background: r.type === "income" ? "rgba(47,211,154,.14)" : "rgba(255,92,122,.14)",
                  }}>
                    {r.type === "income"
                      ? <ArrowDownLeft size={16} color="var(--green)" />
                      : <ArrowUpRight size={16} color="var(--red)" />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 12.5 }}>{r.title}</div>
                    <div style={{ fontSize: 10.5, color: "var(--muted)" }}>
                      {fmtDate(r.date)}{r.sub ? ` · ${r.sub}` : ""}
                    </div>
                  </div>
                  <div className="pgs-mono" style={{
                    fontSize: 13, fontWeight: 800,
                    color: r.type === "income" ? "var(--green)" : "var(--red)",
                  }}>
                    {r.type === "income" ? "+" : "-"}{money(r.amount)}
                  </div>
                  <button
                    onClick={() => (r.kind === "tx" ? onDeleteManual(r.id) : onDeleteInvestment(r.id))}
                    title="ลบรายการ"
                    style={{
                      width: 30, height: 30, borderRadius: 9, flex: "none",
                      border: "1px solid rgba(255,255,255,.09)", background: "rgba(255,255,255,.04)",
                      color: "var(--muted)", cursor: "pointer", display: "grid", placeItems: "center",
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------- ค้างชำระ ---------- */}
      {tab === "debt" && (
        <div className="dk-panel">
          <div className="dk-panel-h">
            <div>
              <div className="dk-panel-t">ยอดค้างชำระ</div>
              <div className="dk-panel-s">แตะชื่อลูกค้าเพื่อดูรายละเอียด</div>
            </div>
            <div className="pgs-mono" style={{ fontWeight: 800, fontSize: 16, color: "var(--red)" }}>{money(totalDue)}</div>
          </div>
          {debts.length === 0 ? <EmptyState text="ไม่มียอดค้างชำระ" /> : (
            <div className="dk-list">
              {debts.map(d => {
                const cust = data.customers.find(c => c.id === d.customerId);
                return (
                  <button
                    key={d.id}
                    onClick={() => cust && openDetail({ type: "customer", item: cust })}
                    className="dk-li"
                    style={{ width: "100%", background: "none", border: "none", borderBottom: "1px solid rgba(255,255,255,.05)", cursor: "pointer", fontFamily: "inherit", color: "inherit", textAlign: "left" }}
                  >
                    <div className="dk-li-ico" style={{ background: "rgba(255,92,122,.14)" }}>
                      <CreditCard size={16} color="var(--red)" />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 12.5 }}>{custName(d.customerId)}</div>
                      <div className="pgs-mono" style={{ fontSize: 10.5, color: "var(--muted)" }}>
                        {d.code} · ชำระแล้ว {money(d.paid)} จาก {money(d.total)}
                      </div>
                    </div>
                    <div className="pgs-mono" style={{ fontSize: 13, fontWeight: 800, color: "var(--red)" }}>
                      ค้าง {money(d.due)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ---------- คำอธิบาย ---------- */}
      <div className="dk-panel" style={{ marginTop: 16, fontSize: 11, color: "var(--muted)", lineHeight: 1.9 }}>
        <b style={{ color: "var(--text)" }}>คำอธิบาย</b><br />
        • <b style={{ color: "var(--green)" }}>รายรับ</b> ในหน้านี้ คือรายการที่บันทึกเพิ่มเอง (ไม่ใช่รายรับจากออเดอร์) ดูยอดรายรับจริงทั้งหมดในหน้า<b style={{ color: "var(--text)" }}>รายงาน</b><br />
        • <b style={{ color: "var(--yellow)" }}>ลงทุน</b> คือเงินที่ซื้อไอดี/โค้ด/ไอเทมเพื่อนำไปขายต่อ ไม่ถือเป็นรายจ่ายขาดทุน<br />
        • <b style={{ color: "var(--red)" }}>ค้างชำระ</b> คือยอดที่ลูกค้ายังไม่ได้จ่าย (ยอดขาย − ยอดที่รับแล้ว)
      </div>
    </div>
  );
}
