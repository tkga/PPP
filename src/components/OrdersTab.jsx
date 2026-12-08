import { useState } from "react";
import {
  Plus, CheckCircle2, Search, Ban, ListFilter, Receipt, Heart, Minus,
} from "lucide-react";
import { ORDER_TYPES, PAYMENT_STATUS, TRADE_STATUS, HIRE_STATUS, HIRE_MODES } from "../constants.js";
import { fmtMoney, fmtDate, orderBalance, clamp0, variantLabel } from "../utils.js";
import StatusDot from "./StatusDot.jsx";
import EmptyState from "./EmptyState.jsx";

export default function OrdersTab({
  data, custName, accName, openNew, openEdit, openReceipt,
  onQuickComplete, onQuickCancel, onQuickTrade, onQuickUse, onQuickHireStatus,
  initialFilter, hideTitle,
}) {
  const [filter, setFilter] = useState(initialFilter || "all");
  const [q, setQ] = useState("");
  const [showAdv, setShowAdv] = useState(false);
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [tradeFilter, setTradeFilter] = useState("all");
  const [hireFilter, setHireFilter] = useState("all");
  const [cancelFilter, setCancelFilter] = useState("active");
  const [sortBy, setSortBy] = useState("date_desc");

  const changeTypeFilter = (t) => {
    setFilter(t);
    setTradeFilter("all");
    setHireFilter("all");
  };

  const filtered = data.orders.filter(o => {
    if (cancelFilter === "active" && o.cancelled) return false;
    if (cancelFilter === "cancelled" && !o.cancelled) return false;
    if (filter !== "all" && o.type !== filter) return false;
    if (paymentFilter !== "all" && o.paymentStatus !== paymentFilter) return false;
    if (filter === "sell_pokemon" && tradeFilter !== "all") {
      if (o.tradeStatus !== tradeFilter) return false;
    }
    if (filter !== "sell_pokemon" && hireFilter !== "all") {
      if (o.type === "sell_pokemon") return false;
      const hs = o.hireStatus === "done" ? "done" : "ongoing";
      if (hs !== hireFilter) return false;
    }
    if (q && !(custName(o.customerId).toLowerCase().includes(q.toLowerCase())
      || (o.pokemonName || "").toLowerCase().includes(q.toLowerCase())
      || (o.farmItems || "").toLowerCase().includes(q.toLowerCase())
      || (o.code || "").toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  }).sort((a, b) => {
    if (sortBy === "date_asc") return (a.createdAt || "").localeCompare(b.createdAt || "");
    if (sortBy === "amount_desc") return (Number(b.price) || 0) - (Number(a.price) || 0);
    if (sortBy === "amount_asc") return (Number(a.price) || 0) - (Number(b.price) || 0);
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });

  const total = filtered.reduce((s, o) => s + (Number(o.price) || 0), 0);
  const totalDue = filtered.reduce((s, o) => s + (o.cancelled ? 0 : orderBalance(o)), 0);

  const typeChips = [
    { k: "all", l: "ทั้งหมด" },
    { k: "sell_pokemon", l: `${ORDER_TYPES.sell_pokemon?.emoji} เทรด` },
    { k: "hire_boss", l: `${ORDER_TYPES.hire_boss?.emoji} ตีบอส` },
    { k: "hire_invite", l: `${ORDER_TYPES.hire_invite?.emoji} เชิญตี` },
    { k: "hire_farm", l: `${ORDER_TYPES.hire_farm?.emoji} ${ORDER_TYPES.hire_farm?.short}` },
  ];

  return (
    <div>
      {/* ---------- แถบบน ---------- */}
      <div className="pgs-row" style={{ marginBottom: 14 }}>
        {!hideTitle && (
          <h2 className="pgs-display" style={{ fontSize: 20, fontWeight: 700, margin: 0 }}>ออเดอร์</h2>
        )}
        <div className="pgs-row" style={{ gap: 8 }}>
          <select className="pgs-select" style={{ width: 165, fontSize: 12 }} value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="date_desc">เรียง: ใหม่สุดก่อน</option>
            <option value="date_asc">เรียง: เก่าสุดก่อน</option>
            <option value="amount_desc">เรียง: ราคามาก-น้อย</option>
            <option value="amount_asc">เรียง: ราคาน้อย-มาก</option>
          </select>
          <button className="pgs-btn pgs-btn-primary" onClick={openNew}><Plus size={15} /> เพิ่ม</button>
        </div>
      </div>

      {/* ---------- ค้นหา ---------- */}
      <div style={{ position: "relative", marginBottom: 14 }}>
        <Search size={14} color="var(--muted)" style={{ position: "absolute", left: 12, top: 12 }} />
        <input className="pgs-input" style={{ paddingLeft: 32 }} placeholder="ค้นหาลูกค้า, Pokémon, รหัส..." value={q} onChange={e => setQ(e.target.value)} />
      </div>

      <div className="dk-orders">
        {/* ---------- คอลัมน์ตัวกรอง ---------- */}
        <div className="dk-orders-side">
          <div className="dk-panel">
            <div className="dk-panel-h">
              <div className="dk-panel-t">ตัวกรอง</div>
              <button className={"pgs-chip" + (showAdv ? " active" : "")} onClick={() => setShowAdv(s => !s)}>
                <ListFilter size={12} style={{ verticalAlign: -2 }} /> เพิ่ม
              </button>
            </div>

            <div className="dk-filters" style={{ marginBottom: 10 }}>
              {typeChips.map(c => (
                <button key={c.k} className={"pgs-chip" + (filter === c.k ? " active" : "")} onClick={() => changeTypeFilter(c.k)}>{c.l}</button>
              ))}
            </div>

            {filter === "sell_pokemon" && (
              <div style={{ marginBottom: 12 }}>
                <div className="pgs-label" style={{ marginBottom: 5 }}>ระบบเทรด</div>
                <div className="dk-filters">
                  {["waiting", "three_hearts", "traded"].filter(k => TRADE_STATUS[k]).map(k => (
                    <button
                      key={k}
                      className={"pgs-chip" + (tradeFilter === k ? " active" : "")}
                      onClick={() => setTradeFilter(f => f === k ? "all" : k)}
                    >{TRADE_STATUS[k].label}</button>
                  ))}
                </div>
              </div>
            )}

            {filter !== "sell_pokemon" && (
              <div style={{ marginBottom: 12 }}>
                <div className="pgs-label" style={{ marginBottom: 5 }}>ตีบอส/เชิญตี/ฟาม</div>
                <div className="dk-filters">
                  {Object.entries(HIRE_STATUS).map(([k, v]) => (
                    <button
                      key={k}
                      className={"pgs-chip" + (hireFilter === k ? " active" : "")}
                      onClick={() => setHireFilter(f => f === k ? "all" : k)}
                    >{v.label}</button>
                  ))}
                </div>
              </div>
            )}

            {showAdv && (
              <div style={{ borderTop: "1px solid rgba(255,255,255,.07)", paddingTop: 12 }}>
                <div className="pgs-label" style={{ marginBottom: 5 }}>สถานะชำระ</div>
                <div className="dk-filters" style={{ marginBottom: 12 }}>
                  <button className={"pgs-chip" + (paymentFilter === "all" ? " active" : "")} onClick={() => setPaymentFilter("all")}>ทั้งหมด</button>
                  {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
                    <button key={k} className={"pgs-chip" + (paymentFilter === k ? " active" : "")} onClick={() => setPaymentFilter(k)}>{v.label}</button>
                  ))}
                </div>
                <div className="pgs-label" style={{ marginBottom: 5 }}>สถานะออเดอร์</div>
                <div className="dk-filters">
                  <button className={"pgs-chip" + (cancelFilter === "active" ? " active" : "")} onClick={() => setCancelFilter("active")}>ปกติ</button>
                  <button className={"pgs-chip" + (cancelFilter === "cancelled" ? " active" : "")} onClick={() => setCancelFilter("cancelled")}>ยกเลิกแล้ว</button>
                  <button className={"pgs-chip" + (cancelFilter === "all" ? " active" : "")} onClick={() => setCancelFilter("all")}>ทั้งหมด</button>
                </div>
              </div>
            )}

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,.07)" }}>
              <div className="pgs-label">สรุปที่กรองอยู่</div>
              <div className="dk-row-mini"><span>จำนวน</span><b>{filtered.length} รายการ</b></div>
              <div className="dk-row-mini"><span>ยอดรวม</span><b>฿{fmtMoney(total)}</b></div>
              <div className="dk-row-mini"><span>ค้างชำระ</span><b style={{ color: "var(--red)" }}>฿{fmtMoney(totalDue)}</b></div>
            </div>
          </div>
        </div>

        {/* ---------- คอลัมน์รายการ ---------- */}
        <div>
          {filtered.length === 0 ? <EmptyState text="ไม่พบออเดอร์" /> : filtered.map(o => {
            const balance = orderBalance(o);
            const isHire = o.type !== "sell_pokemon";
            const isRoundsHire = o.type === "hire_boss" || o.type === "hire_invite";
            const isFarm = o.type === "hire_farm";
            const hireTotal = clamp0(o.hireTotal);
            const hireUsed = clamp0(o.hireUsed);
            const hireFull = hireTotal > 0 && hireUsed >= hireTotal;
            const isCompleted = isHire ? o.hireStatus === "done" : o.paymentStatus === "paid";
            const accent = o.cancelled ? "var(--muted)" : o.paymentStatus === "paid" ? "var(--green)" : o.paymentStatus === "partial" ? "var(--yellow)" : "var(--red)";

            return (
              <div
                key={o.id}
                className="dk-panel"
                style={{ marginBottom: 10, padding: 14, cursor: "pointer", opacity: o.cancelled ? 0.62 : 1, borderLeft: `3px solid ${accent}` }}
                onClick={() => openEdit(o)}
              >
                <div className="pgs-row" style={{ alignItems: "flex-start" }}>
                  <div style={{ display: "flex", gap: 10, minWidth: 0 }}>
                    <div className="dk-li-ico" style={{ background: "rgba(255,255,255,.06)" }}>
                      {ORDER_TYPES[o.type].emoji}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 13.5, textDecoration: o.cancelled ? "line-through" : "none" }}>
                        {custName(o.customerId)}
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
                        {o.type === "sell_pokemon"
                          ? `${o.pokemonName || ""}${(o.pokemonVariants || []).filter(v => v !== "normal").length ? " (" + o.pokemonVariants.filter(v => v !== "normal").map(v => variantLabel(data, v)).join(", ") + ")" : ""} x${o.quantity || 1}`
                          : isFarm
                            ? `${ORDER_TYPES[o.type].label}${o.farmDate ? " · นัดวันที่ " + fmtDate(o.farmDate) : ""}`
                            : `${ORDER_TYPES[o.type].label} · ${HIRE_MODES[o.hireMode]?.label || ""}`}
                        {o.sourceAccountId ? ` · ${accName(o.sourceAccountId)}` : ""}
                      </div>
                      {isFarm && o.farmItems && (
                        <div style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>{o.farmItems}</div>
                      )}
                      <div className="pgs-mono" style={{ fontSize: 10.5, color: "var(--muted)", marginTop: 3 }}>{o.code} · {fmtDate(o.createdAt)}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: "right", flex: "none" }}>
                    <div className="pgs-mono" style={{ fontWeight: 800, fontSize: 15, marginBottom: 4 }}>฿{fmtMoney(o.price)}</div>
                    <StatusDot payment={o.paymentStatus} trade={o.type === "sell_pokemon" ? o.tradeStatus : null} cancelled={o.cancelled} />
                  </div>
                </div>

                {!o.cancelled && o.paymentStatus === "partial" && (
                  <div style={{ fontSize: 11.5, color: "var(--red)", marginTop: 8, fontWeight: 600 }}>ค้างชำระ ฿{fmtMoney(balance)}</div>
                )}

                {!o.cancelled && isRoundsHire && (
                  <div className="pgs-row" style={{ marginTop: 10, background: "rgba(255,255,255,.04)", borderRadius: 12, padding: "8px 10px" }}>
                    <span style={{ fontSize: 11.5, color: "var(--muted)" }}>
                      ใช้ไปแล้ว <span className="pgs-mono" style={{ color: "var(--text)", fontWeight: 700 }}>{hireUsed}</span> / {hireTotal} ตัว
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {o.hireStatus !== "done" && (
                        <>
                          <button className="pgs-iconbtn" style={{ padding: 5 }} disabled={hireUsed <= 0}
                            onClick={(e) => { e.stopPropagation(); onQuickUse(o, -1); }} title="ลดจำนวนที่ใช้">
                            <Minus size={12} />
                          </button>
                          <button className="pgs-iconbtn" style={{ padding: 5, borderColor: "rgba(255,203,5,0.4)" }}
                            disabled={hireTotal > 0 && hireUsed >= hireTotal}
                            onClick={(e) => { e.stopPropagation(); onQuickUse(o, 1); }} title="ใช้ไปวันนี้ +1">
                            <Plus size={12} />
                          </button>
                        </>
                      )}
                      <span className="pgs-badge" style={{ background: HIRE_STATUS[o.hireStatus === "done" ? "done" : "ongoing"].color + "22", color: HIRE_STATUS[o.hireStatus === "done" ? "done" : "ongoing"].color }}>
                        {HIRE_STATUS[o.hireStatus === "done" ? "done" : "ongoing"].label}
                      </span>
                    </div>
                  </div>
                )}

                {!o.cancelled && isRoundsHire && o.hireStatus !== "done" && hireFull && (
                  <button className="pgs-btn pgs-btn-outline" style={{ width: "100%", marginTop: 8, fontSize: 12, padding: "8px 10px" }}
                    onClick={(e) => { e.stopPropagation(); onQuickHireStatus(o.id, "done"); }}>
                    <CheckCircle2 size={13} /> เสร็จสิ้น (ครบจำนวนแล้ว)
                  </button>
                )}

                {!o.cancelled && isFarm && (
                  <div className="pgs-row" style={{ marginTop: 10, background: "rgba(255,255,255,.04)", borderRadius: 12, padding: "8px 10px" }}>
                    <span className="pgs-badge" style={{ background: HIRE_STATUS[o.hireStatus === "done" ? "done" : "ongoing"].color + "22", color: HIRE_STATUS[o.hireStatus === "done" ? "done" : "ongoing"].color }}>
                      {HIRE_STATUS[o.hireStatus === "done" ? "done" : "ongoing"].label}
                    </span>
                    {o.hireStatus !== "done" && (
                      <button className="pgs-btn pgs-btn-outline" style={{ padding: "6px 10px", fontSize: 11 }}
                        onClick={(e) => { e.stopPropagation(); onQuickHireStatus(o.id, "done"); }}>
                        <CheckCircle2 size={12} /> เสร็จสิ้น
                      </button>
                    )}
                  </div>
                )}

                {!o.cancelled && !isHire && o.tradeStatus !== "traded" && (
                  <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                    <button className="pgs-btn pgs-btn-outline" style={{ padding: "7px 11px", fontSize: 11.5 }}
                      onClick={(e) => { e.stopPropagation(); onQuickTrade(o.id, "traded"); }}>
                      <CheckCircle2 size={12} /> เทรดแล้ว
                    </button>
                    {o.tradeStatus === "three_hearts" && (
                      <button className="pgs-btn pgs-btn-outline" style={{ padding: "7px 11px", fontSize: 11.5, borderColor: "rgba(255,203,5,0.4)" }}
                        onClick={(e) => { e.stopPropagation(); onQuickTrade(o.id, "waiting"); }}>
                        <Heart size={12} /> ทำ 3 ใจครบ
                      </button>
                    )}
                  </div>
                )}

                <div className="pgs-row" style={{ marginTop: 10, gap: 6 }}>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {!o.cancelled && o.type === "sell_pokemon" && o.paymentStatus !== "paid" && (
                      <button className="pgs-btn pgs-btn-outline" style={{ padding: "7px 11px", fontSize: 11.5 }}
                        onClick={(e) => { e.stopPropagation(); onQuickComplete(o); }}>
                        <CheckCircle2 size={12} /> เสร็จสิ้น
                      </button>
                    )}
                    {!o.cancelled && !isCompleted && (
                      <button className="pgs-btn pgs-btn-danger" style={{ padding: "7px 11px", fontSize: 11.5 }}
                        onClick={(e) => { e.stopPropagation(); onQuickCancel(o.id); }}>
                        <Ban size={12} /> ยกเลิก
                      </button>
                    )}
                  </div>
                  <button className="pgs-iconbtn" onClick={(e) => { e.stopPropagation(); openReceipt(o); }} title="ใบเสร็จ">
                    <Receipt size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
