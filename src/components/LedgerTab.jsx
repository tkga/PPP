import { useMemo, useState } from "react";
import {
  Plus, Trash2, X, ArrowDownLeft, ArrowUpRight, Wallet, CalendarDays, Filter,
} from "lucide-react";
import { fmtMoney, fmtDate, genId, todayStr } from "../utils.js";
import EmptyState from "./EmptyState.jsx";
import SubHeader from "./SubHeader.jsx";

// หมวดหมู่มาตรฐาน (แก้/เพิ่มได้จากไฟล์นี้)
const CATEGORIES = [
  { key: "อาหาร", emoji: "🍜" },
  { key: "เดินทาง", emoji: "🚌" },
  { key: "กีฬาและฉลอง", emoji: "🏠" },
  { key: "ช้อปปิ้ง", emoji: "🛍️" },
  { key: "สุขภาพ", emoji: "💊" },
  { key: "บันเทิง", emoji: "🎮" },
  { key: "การเรียนรู้", emoji: "📚" },
  { key: "ลงทุน", emoji: "💰" },
  { key: "หวย", emoji: "🎰" },
  { key: "Pokémon", emoji: "🕹️" },
  { key: "ให้เป็นเงิน", emoji: "📱" },
  { key: "ค่าห้อง", emoji: "🏨" },
  { key: "ค่าเดิน", emoji: "🚕" },
  { key: "มิติซล", emoji: "📶" },
  { key: "7-11", emoji: "🥤" },
  { key: "น้ำมัน", emoji: "⛽" },
  { key: "ภาษีรถ", emoji: "🚗" },
  { key: "เสื้อ", emoji: "👕" },
  { key: "เติมเงินมือถือ", emoji: "📲" },
  { key: "อื่นๆ", emoji: "✨" },
];

const CHANNELS = ["เงินสด", "โอนเข้า", "บัตรเครดิต", "บัตรเดบิต", "พร้อมเพย์", "ทรู", "QR PromptPay"];

const TYPE_TABS = [
  { k: "expense", l: "รายจ่าย" },
  { k: "income", l: "รายรับ" },
  { k: "transfer", l: "โอนเข้า" },
];

export default function LedgerTab({
  data, setData, onSaveManual, onDeleteManual, onSaveInvestment, onDeleteInvestment,
  accName, back, hideTitle, monthKey,
}) {
  const [type, setType] = useState("expense");
  const [cat, setCat] = useState("");
  const [scope, setScope] = useState("all");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState({
    category: "อาหาร", channel: "เงินสด", amount: "", date: todayStr(), note: "", accountId: "",
  });
  const [customCats, setCustomCats] = useState([]);
  const [newCat, setNewCat] = useState("");
  const [showNewCat, setShowNewCat] = useState(false);

  const mk = monthKey || todayStr().slice(0, 7);
  const money = (v) => "฿" + fmtMoney(v);

  const allCats = useMemo(() => {
    const list = [...CATEGORIES];
    customCats.forEach(c => list.push({ key: c, emoji: "🏷️" }));
    return list;
  }, [customCats]);

  const rows = useMemo(() => {
    const tx = (data.manualTx || []).map(t => ({
      id: t.id, kind: "tx", date: t.date || "",
      type: t.type === "income" ? "income" : "expense",
      category: t.category || "อื่นๆ",
      channel: t.channel || "เงินสด",
      amount: Number(t.amount) || 0,
      note: t.note || "",
      accountId: t.accountId || "",
    }));
    const inv = (data.investmentHistory || []).map(h => ({
      id: h.id, kind: "invest", date: h.date || "",
      type: "expense",
      category: "ลงทุน",
      channel: "เงินสด",
      amount: Number(h.amount) || 0,
      note: h.note || "",
      accountId: h.accountId || "",
    }));
    return [...tx, ...inv].sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  }, [data.manualTx, data.investmentHistory]);

  const typeFilter = (r) => {
    if (type === "expense") return r.type === "expense";
    if (type === "income") return r.type === "income" && r.category !== "โอนเข้า" && r.channel !== "โอนเข้า";
    return r.type === "income" && (r.category === "โอนเข้า" || r.channel === "โอนเข้า");
  };

  const filtered = rows.filter(r => {
    if (!typeFilter(r)) return false;
    if (cat && r.category !== cat) return false;
    if (scope === "month" && !(r.date || "").startsWith(mk)) return false;
    return true;
  });

  const total = filtered.reduce((s, r) => s + r.amount, 0);
  const countByCat = useMemo(() => {
    const m = {};
    filtered.forEach(r => { m[r.category] = (m[r.category] || 0) + r.amount; });
    return m;
  }, [filtered]);

  // ---------- ฟอร์ม ----------
  function openAdd(preCat) {
    setEditId(null);
    setForm({
      category: preCat || cat || "อาหาร",
      channel: type === "transfer" ? "โอนเข้า" : "เงินสด",
      amount: "", date: todayStr(), note: "", accountId: "",
    });
    setShowForm(true);
  }
  function openEdit(r) {
    setEditId(r);
    setForm({
      category: r.category, channel: r.channel, amount: String(r.amount || ""),
      date: r.date || todayStr(), note: r.note || "", accountId: r.accountId || "",
    });
    setShowForm(true);
  }
  function submit() {
    const amt = Number(form.amount) || 0;
    if (!amt || amt <= 0) return;
    const isTransfer = type === "transfer";
    const payload = {
      id: editId && editId.kind === "tx" ? editId.id : genId(),
      type: type === "expense" ? "expense" : "income",
      category: isTransfer ? "โอนเข้า" : form.category,
      channel: form.channel || (isTransfer ? "โอนเข้า" : "เงินสด"),
      amount: amt,
      date: form.date || todayStr(),
      accountId: form.accountId || "",
      note: form.note || "",
    };
    if (editId && editId.kind === "tx") {
      // แก้ไขรายการเดิม
      const found = (data.manualTx || []).find(t => t.id === editId.id);
      if (found) {
        const next = { ...found, ...payload };
        if (setData) setData(d => ({ ...d, manualTx: (d.manualTx || []).map(t => (t.id === found.id ? next : t)) }));
      }
    } else {
      onSaveManual(payload);
    }
    setShowForm(false);
    setEditId(null);
  }
  function removeRow(r) {
    if (r.kind === "tx") onDeleteManual(r.id);
    else onDeleteInvestment(r.id);
  }
  function addCategory() {
    const name = newCat.trim();
    if (!name) return;
    if (!customCats.includes(name)) setCustomCats(c => [...c, name]);
    setCat(name);
    setNewCat("");
    setShowNewCat(false);
  }

  return (
    <div>
      {!hideTitle && <SubHeader title="บันทึก" back={back} />}

      {/* ---------- แท็บประเภท ---------- */}
      <div className="dk-seg" style={{ marginBottom: 14, display: "flex" }}>
        {TYPE_TABS.map(t => (
          <button key={t.k} className={type === t.k ? "on" : ""} style={{ flex: 1 }} onClick={() => { setType(t.k); setCat(""); }}>
            {t.l}
          </button>
        ))}
      </div>

      {/* ---------- การ์ดยอดใหญ่ ---------- */}
      <div className="dk-big" style={{ marginBottom: 16 }}>
        <div className="pgs-row" style={{ marginBottom: 2 }}>
          <span className="dk-big-k">
            จำนวนเงิน{type === "expense" ? "รายจ่าย" : type === "income" ? "รายรับ" : "โอนเข้า"}
            {scope === "month" ? " · เดือนที่เลือก" : " · ทั้งหมด"}
          </span>
          {type === "expense"
            ? <ArrowUpRight size={17} color="var(--red)" />
            : <ArrowDownLeft size={17} color="var(--green)" />}
        </div>
        <div className={"dk-big-v " + (type === "expense" ? "out" : "in")}>{money(total)}</div>
        <div className="pgs-row" style={{ marginTop: 12, gap: 8 }}>
          <span className="pgs-badge" style={{ background: "rgba(255,255,255,.07)", color: "var(--muted)" }}>{filtered.length} รายการ</span>
          {cat && (
            <button className="pgs-badge" style={{ background: "rgba(255,201,60,.14)", color: "var(--yellow)", border: "none", cursor: "pointer" }} onClick={() => setCat("")}>
              {cat} ✕
            </button>
          )}
          <button className="pgs-badge" style={{ background: "rgba(91,140,255,.14)", color: "var(--blue)", border: "none", cursor: "pointer" }} onClick={() => setScope(s => s === "all" ? "month" : "all")}>
            <CalendarDays size={11} /> {scope === "all" ? "ทั้งหมด" : "เฉพาะเดือนนี้"}
          </button>
        </div>
      </div>

      {/* ---------- ปุ่มเพิ่ม ---------- */}
      <button className="pgs-btn pgs-btn-primary pgs-btn-block" style={{ marginBottom: 16, padding: "13px 0" }} onClick={() => openAdd()}>
        <Plus size={17} /> เพิ่มรายการใหม่
      </button>

      {/* ---------- หมวดหมู่ ---------- */}
      <div className="pgs-sectiontitle" style={{ marginTop: 0 }}>หมวดหมู่</div>
      <div className="dk-tiles" style={{ marginBottom: 18 }}>
        {allCats.map(c => (
          <button
            key={c.key}
            className={"dk-tile" + (cat === c.key ? " on" : "")}
            onClick={() => setCat(cat === c.key ? "" : c.key)}
          >
            <span className="dk-tile-ico">{c.emoji}</span>
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{c.key}</span>
          </button>
        ))}
        <button className="dk-tile dk-tile-add" onClick={() => setShowNewCat(s => !s)}>
          <Plus size={15} /> หมวดใหม่
        </button>
      </div>

      {showNewCat && (
        <div className="dk-panel" style={{ marginBottom: 16, padding: 12 }}>
          <div className="pgs-label" style={{ marginBottom: 6 }}>ชื่อหมวดหมู่ใหม่</div>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={newCat}
              onChange={e => setNewCat(e.target.value)}
              onKeyDown={e => { if (e.key === "Enter") addCategory(); }}
              placeholder="เช่น ค่าเช่าไอดี"
              style={{ flex: 1 }}
            />
            <button className="pgs-btn pgs-btn-primary" onClick={addCategory}>เพิ่ม</button>
          </div>
        </div>
      )}

      {/* ---------- ตารางรายการ ---------- */}
      <div className="dk-panel">
        <div className="dk-panel-h">
          <div>
            <div className="dk-panel-t">รายการบันทึก</div>
            <div className="dk-panel-s">คอลัมน์: วันที่ · หมวดหมู่ · ช่องทางจ่ายเงิน · จำนวนเงิน</div>
          </div>
        </div>

        {filtered.length === 0 ? <EmptyState text="ยังไม่มีรายการในหมวดหมู่นี้" /> : (
          <div className="dk-tbl" style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 420 }}>
              <div className="dk-tr dk-th">
                <span style={{ width: 96 }}>วันที่</span>
                <span style={{ flex: 1 }}>รายการ / ช่องทางจ่ายเงิน</span>
                <span style={{ width: 110, textAlign: "right" }}>จำนวนเงิน</span>
                <span style={{ width: 34 }} />
              </div>
              {filtered.map(r => (
                <div key={r.kind + r.id} className="dk-tr" style={{ cursor: "pointer" }} onClick={() => openEdit(r)}>
                  <span style={{ width: 96, color: "var(--muted)", fontSize: 11.5 }}>{fmtDate(r.date)}</span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: 700, fontSize: 12.5 }}>
                      {r.category}
                      {r.note ? <span style={{ fontWeight: 400, color: "var(--muted)" }}> · {r.note}</span> : null}
                    </span>
                    <span style={{ display: "block", fontSize: 10.5, color: "var(--muted)", marginTop: 2 }}>
                      {r.channel}
                      {r.accountId ? ` · ${accName(r.accountId)}` : ""}
                    </span>
                  </span>
                  <span
                    className="dk-amount"
                    style={{ width: 110, textAlign: "right", fontSize: 13, color: r.type === "income" ? "var(--green)" : "var(--red)" }}
                  >
                    {r.type === "income" ? "+" : "-"}{money(r.amount)}
                  </span>
                  <span style={{ width: 34, textAlign: "right" }}>
                    <button
                      onClick={(e) => { e.stopPropagation(); removeRow(r); }}
                      title="ลบรายการ"
                      style={{
                        width: 26, height: 26, borderRadius: 8,
                        border: "1px solid rgba(255,255,255,.09)", background: "rgba(255,255,255,.04)",
                        color: "var(--muted)", cursor: "pointer", display: "grid", placeItems: "center",
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ---------- สรุปตามหมวดหมู่ ---------- */}
      {Object.keys(countByCat).length > 0 && (
        <>
          <div className="pgs-sectiontitle">สรุปตามหมวดหมู่</div>
          <div className="dk-panel">
            <div className="dk-list">
              {Object.entries(countByCat).sort((a, b) => b[1] - a[1]).map(([k, v]) => (
                <div key={k} className="dk-li">
                  <span className="dk-li-ico" style={{ background: "rgba(255,255,255,.06)", fontSize: 15 }}>
                    {(allCats.find(c => c.key === k) || { emoji: "🏷️" }).emoji}
                  </span>
                  <span style={{ flex: 1, fontSize: 12.5, fontWeight: 600 }}>{k}</span>
                  <span className="dk-amount" style={{ fontSize: 13, color: type === "expense" ? "var(--red)" : "var(--green)" }}>
                    {money(v)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ---------- ฟอร์มเพิ่ม/แก้ไข ---------- */}
      {showForm && (
        <div className="pgs-overlay" style={{ position: "fixed", inset: 0, zIndex: 80, display: "grid", placeItems: "center", padding: 16 }} onClick={() => setShowForm(false)}>
          <div
            className="dk-panel"
            style={{ width: "100%", maxWidth: 440, maxHeight: "88vh", overflowY: "auto", boxShadow: "0 24px 60px rgba(0,0,0,.6)" }}
            onClick={e => e.stopPropagation()}
          >
            <div className="dk-panel-h">
              <div className="dk-panel-t">{editId ? "แก้ไขรายการ" : "เพิ่มรายการใหม่"}</div>
              <button className="pgs-iconbtn" onClick={() => setShowForm(false)}><X size={15} /></button>
            </div>

            <div style={{ display: "grid", gap: 12 }}>
              <div>
                <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>ประเภท</label>
                <div className="dk-seg" style={{ display: "flex", width: "100%" }}>
                  {TYPE_TABS.map(t => (
                    <button
                      key={t.k}
                      className={type === t.k ? "on" : ""}
                      style={{ flex: 1 }}
                      onClick={() => {
                        setType(t.k);
                        setForm(f => ({
                          ...f,
                          channel: t.k === "transfer" ? "โอนเข้า" : f.channel,
                          category: t.k === "transfer" ? "โอนเข้า" : f.category,
                        }));
                      }}
                    >{t.l}</button>
                  ))}
                </div>
              </div>

              {type !== "transfer" && (
                <div>
                  <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>หมวดหมู่</label>
                  <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    {allCats.map(c => <option key={c.key} value={c.key}>{c.emoji} {c.key}</option>)}
                  </select>
                </div>
              )}

              <div>
                <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>ช่องทางจ่ายเงิน</label>
                <select value={form.channel} onChange={e => setForm(f => ({ ...f, channel: e.target.value }))}>
                  {CHANNELS.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                <div>
                  <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>จำนวนเงิน</label>
                  <input type="number" inputMode="decimal" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0" />
                </div>
                <div>
                  <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>วันที่</label>
                  <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
                </div>
              </div>

              <div>
                <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>ไอดีที่เกี่ยวข้อง (ถ้ามี)</label>
                <select value={form.accountId} onChange={e => setForm(f => ({ ...f, accountId: e.target.value }))}>
                  <option value="">— ไม่ระบุ —</option>
                  {(data.gameAccounts || []).map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </div>

              <div>
                <label className="pgs-label" style={{ display: "block", marginBottom: 5 }}>หมายเหตุ</label>
                <input value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} placeholder="รายละเอียดเพิ่มเติม" />
              </div>
            </div>

            <div style={{ display: "flex", gap: 8, marginTop: 18 }}>
              <button className="pgs-btn pgs-btn-outline" style={{ flex: 1 }} onClick={() => setShowForm(false)}>ยกเลิก</button>
              <button className="pgs-btn pgs-btn-primary" style={{ flex: 1 }} onClick={submit}>บันทึก</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
