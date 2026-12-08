export default function GlobalStyle() {
  return (
    <style>{`
@import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Thai:wght@400;500;600;700&family=Inter:wght@400;500;600;700;800&display=swap');

:root {
  --bg: #090b14;
  --bg-2: #0f1220;
  --card: rgba(255,255,255,0.045);
  --card-2: rgba(255,255,255,0.075);
  --text: #f4f6fd;
  --muted: #9499b8;
  --yellow: #ffc93c;
  --green: #35d39a;
  --red: #ff5c7a;
  --blue: #6d8bff;
  --purple: #a78bfa;
  --cyan: #46e0d0;
  --border: rgba(255,255,255,0.09);
  --r-sm: 12px;
  --r: 18px;
  --r-lg: 24px;
  --shadow: 0 10px 30px rgba(0,0,0,0.38);
  --grad-gold: linear-gradient(135deg,#ffe08a 0%,#ffc93c 48%,#f59f1a 100%);
  --grad-blue: linear-gradient(135deg,#7d9bff 0%,#a78bfa 100%);
  --grad-green: linear-gradient(135deg,#56f0b4 0%,#1fc98c 100%);
  --grad-red: linear-gradient(135deg,#ff8da3 0%,#ff4d6d 100%);
}

* { -webkit-tap-highlight-color: transparent; }

html, body {
  margin: 0; padding: 0;
  background: var(--bg);
  color: var(--text);
  font-family: 'IBM Plex Sans Thai', 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
  font-feature-settings: "ss01";
  -webkit-font-smoothing: antialiased;
}

::selection { background: rgba(255,201,60,.3); color: #fff; }

/* ---------- พื้นหลังออโรรา ---------- */
.pgs-root {
  position: relative;
  min-height: 100vh;
  max-width: 480px;
  margin: 0 auto;
  background:
    radial-gradient(900px 520px at 12% -6%, rgba(109,139,255,0.20), transparent 62%),
    radial-gradient(760px 460px at 92% 2%, rgba(255,201,60,0.13), transparent 60%),
    radial-gradient(700px 500px at 50% 108%, rgba(53,211,154,0.12), transparent 62%),
    linear-gradient(180deg, #0a0c17 0%, #090b14 100%);
  background-attachment: fixed;
  overflow-x: hidden;
}

/* ---------- เลื่อน ---------- */
.pgs-scroll {
  padding: 16px 14px 96px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,0.16) transparent;
}
.pgs-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
.pgs-scroll::-webkit-scrollbar-track { background: transparent; }
.pgs-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.16); border-radius: 99px; }

/* ---------- การ์ด ---------- */
.pgs-card {
  position: relative;
  border-radius: var(--r);
  border: 1px solid var(--border);
  background: linear-gradient(170deg, rgba(255,255,255,0.055), rgba(255,255,255,0.018));
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  box-shadow: var(--shadow);
  color: var(--text);
  overflow: hidden;
}
.pgs-card::before {
  content: "";
  position: absolute; top: 0; left: 14px; right: 14px; height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.22), transparent);
  pointer-events: none;
}
button.pgs-card { cursor: pointer; transition: transform .18s cubic-bezier(.22,1,.36,1), box-shadow .18s ease, border-color .18s ease; }
button.pgs-card:hover { transform: translateY(-2px); border-color: rgba(255,201,60,0.32); box-shadow: 0 16px 36px rgba(0,0,0,0.46); }
button.pgs-card:active { transform: translateY(0) scale(.995); }

.pgs-statcard {
  border-radius: var(--r-sm);
  border: 1px solid var(--border);
  background: linear-gradient(170deg, rgba(255,255,255,0.055), rgba(255,255,255,0.02));
  box-shadow: 0 6px 18px rgba(0,0,0,0.28);
  color: var(--text);
}
button.pgs-statcard { cursor: pointer; transition: transform .18s ease, border-color .18s ease; }
button.pgs-statcard:hover { transform: translateY(-2px); border-color: rgba(255,201,60,0.3); }

/* ---------- แถว / หัวข้อ ---------- */
.pgs-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.pgs-sectiontitle {
  font-size: 12px; font-weight: 700; letter-spacing: .4px;
  color: var(--muted); text-transform: none;
  margin: 18px 0 10px;
  display: flex; align-items: center; gap: 8px;
}
.pgs-sectiontitle::before {
  content: ""; width: 3px; height: 13px; border-radius: 99px;
  background: var(--grad-gold); flex: none;
}
.pgs-mono { font-family: 'Inter', 'IBM Plex Sans Thai', monospace; font-variant-numeric: tabular-nums; letter-spacing: -.2px; }
.pgs-display { font-family: 'Inter', monospace; }

/* ---------- ปุ่ม ---------- */
.pgs-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 7px;
  border-radius: var(--r-sm);
  border: 1px solid transparent;
  padding: 10px 14px;
  font-size: 13px; font-weight: 700; font-family: inherit;
  cursor: pointer;
  transition: transform .14s ease, filter .18s ease, box-shadow .18s ease, background .18s ease;
  color: var(--text);
}
.pgs-btn:active { transform: scale(.97); }
.pgs-btn-primary {
  background: var(--grad-gold); color: #1a1405; border: none;
  box-shadow: 0 8px 20px rgba(255,201,60,0.28);
}
.pgs-btn-primary:hover { filter: brightness(1.06); }
.pgs-btn-outline { background: rgba(255,255,255,0.05); border-color: var(--border); color: var(--text); }
.pgs-btn-outline:hover { background: rgba(255,255,255,0.1); }
.pgs-btn-ghost { background: transparent; color: var(--muted); }
.pgs-btn-ghost:hover { color: var(--text); background: rgba(255,255,255,0.06); }
.pgs-btn-danger { background: var(--grad-red); color: #fff; border: none; }
.pgs-btn-block { width: 100%; }
.pgs-btn:disabled { opacity: .5; cursor: not-allowed; }

/* ---------- ชิป ---------- */
.pgs-chip {
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.045);
  color: var(--muted);
  border-radius: 999px;
  padding: 6px 13px;
  font-size: 12px; font-weight: 600; font-family: inherit;
  cursor: pointer;
  transition: all .18s ease;
  white-space: nowrap;
}
.pgs-chip:hover { color: var(--text); background: rgba(255,255,255,0.09); }
.pgs-chip.active {
  background: var(--grad-gold); color: #1a1405; border-color: transparent;
  box-shadow: 0 6px 18px rgba(255,201,60,0.3);
}

/* ---------- อินพุต ---------- */
.pgs-root input, .pgs-root select, .pgs-root textarea {
  width: 100%;
  background: rgba(255,255,255,0.05);
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  color: var(--text);
  font-family: inherit;
  font-size: 13px;
  padding: 11px 13px;
  outline: none;
  transition: border-color .18s ease, box-shadow .18s ease, background .18s ease;
}
.pgs-root input:focus, .pgs-root select:focus, .pgs-root textarea:focus {
  border-color: rgba(255,201,60,0.5);
  background: rgba(255,255,255,0.075);
  box-shadow: 0 0 0 3px rgba(255,201,60,0.12);
}
.pgs-root input::placeholder, .pgs-root textarea::placeholder { color: #6c7291; }
.pgs-root select option { background: #151827; color: var(--text); }
.pgs-root label { font-size: 11.5px; color: var(--muted); font-weight: 600; }
.pgs-root hr { border: none; border-top: 1px solid var(--border); margin: 14px 0; }

/* ---------- สถานะ ---------- */
.pgs-badge {
  display: inline-flex; align-items: center; gap: 5px;
  border-radius: 999px; padding: 3px 9px;
  font-size: 10.5px; font-weight: 700;
  border: 1px solid transparent;
}
.pgs-badge-paid { background: rgba(53,211,154,0.14); color: var(--green); border-color: rgba(53,211,154,0.3); }
.pgs-badge-partial { background: rgba(255,201,60,0.14); color: var(--yellow); border-color: rgba(255,201,60,0.3); }
.pgs-badge-pending { background: rgba(255,92,122,0.14); color: var(--red); border-color: rgba(255,92,122,0.3); }
.pgs-badge-wait { background: rgba(109,139,255,0.14); color: var(--blue); border-color: rgba(109,139,255,0.3); }
.pgs-badge-done { background: rgba(70,224,208,0.14); color: var(--cyan); border-color: rgba(70,224,208,0.3); }
.pgs-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex: none; }
.pgs-dot.paid { background: var(--green); box-shadow: 0 0 0 3px rgba(53,211,154,0.16); }
.pgs-dot.partial { background: var(--yellow); box-shadow: 0 0 0 3px rgba(255,201,60,0.16); }
.pgs-dot.pending { background: var(--red); box-shadow: 0 0 0 3px rgba(255,92,122,0.16); }

/* ---------- โครงหน้าใหม่ ---------- */
.pgs-dash { display: flex; flex-direction: column; gap: 0; }

.pgs-greet {
  display: flex; align-items: flex-end; justify-content: space-between; gap: 12px;
  margin: 4px 0 14px;
}
.pgs-greet-sub { font-size: 11.5px; color: var(--muted); letter-spacing: .3px; }
.pgs-greet-title {
  font-size: 23px; font-weight: 800; line-height: 1.2; margin-top: 2px;
  background: linear-gradient(120deg, #ffffff 10%, #ffd76a 55%, #ff9f1c 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
}
.pgs-ico-btn {
  width: 42px; height: 42px; border-radius: 14px; flex: none;
  display: grid; place-items: center;
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.05);
  color: var(--text); cursor: pointer;
  transition: all .18s ease;
}
.pgs-ico-btn:hover { background: rgba(255,255,255,0.11); transform: translateY(-2px); border-color: rgba(255,201,60,0.3); }

.pgs-seg {
  display: flex; gap: 4px; padding: 4px;
  background: rgba(255,255,255,0.05);
  border: 1px solid var(--border);
  border-radius: 999px;
  margin-bottom: 14px;
}
.pgs-seg button {
  flex: 1; padding: 8px 0; border: none; border-radius: 999px;
  background: transparent; color: var(--muted);
  font-size: 12px; font-weight: 700; font-family: inherit; cursor: pointer;
  transition: all .2s cubic-bezier(.22,1,.36,1);
}
.pgs-seg button:hover { color: var(--text); }
.pgs-seg button.on {
  background: var(--grad-gold); color: #1a1405;
  box-shadow: 0 6px 18px rgba(255,201,60,0.3);
}

.pgs-hero {
  position: relative;
  border-radius: var(--r-lg);
  padding: 20px;
  overflow: hidden;
  border: 1px solid rgba(255,255,255,0.12);
  background: linear-gradient(140deg, rgba(255,201,60,0.16) 0%, rgba(109,139,255,0.15) 45%, rgba(53,211,154,0.16) 100%);
  box-shadow: 0 18px 44px rgba(0,0,0,0.45);
}
.pgs-hero::before {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(115deg, rgba(255,255,255,0.10), transparent 46%);
  pointer-events: none;
}
.pgs-hero::after {
  content: ""; position: absolute; left: -30%; right: -30%; bottom: -78%; height: 200px;
  background: radial-gradient(closest-side, rgba(255,201,60,0.26), transparent 72%);
  pointer-events: none;
}
.pgs-hero > * { position: relative; z-index: 1; }
.pgs-hero-label { font-size: 11px; color: rgba(255,255,255,0.62); letter-spacing: .5px; }
.pgs-hero-num {
  font-family: 'Inter', monospace; font-weight: 800; font-size: 38px; line-height: 1.05;
  letter-spacing: -1.4px;
  background: linear-gradient(120deg, #ffffff 0%, #b8ffe0 45%, #6ff0c0 100%);
  -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 6px 20px rgba(0,0,0,.4));
}
.pgs-hero-num.neg { background: linear-gradient(120deg, #ffd8e0 0%, #ff7d95 60%, #ff4d6d 100%); -webkit-background-clip: text; background-clip: text; }
.pgs-hero-mini {
  background: rgba(0,0,0,0.28);
  border: 1px solid rgba(255,255,255,0.09);
  border-radius: 14px; padding: 10px 11px;
}
.pgs-hero-mini .k { font-size: 10px; color: rgba(255,255,255,0.55); }
.pgs-hero-mini .v { font-family: 'Inter', monospace; font-weight: 800; font-size: 15px; margin-top: 2px; }

.pgs-kpis { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.pgs-kpi {
  border-radius: var(--r); padding: 13px;
  border: 1px solid var(--border);
  background: linear-gradient(170deg, rgba(255,255,255,0.055), rgba(255,255,255,0.018));
  box-shadow: 0 6px 18px rgba(0,0,0,0.26);
  transition: transform .18s ease, border-color .18s ease;
}
.pgs-kpi:hover { transform: translateY(-2px); border-color: rgba(255,255,255,0.18); }
.pgs-kpi-ico {
  width: 30px; height: 30px; border-radius: 10px;
  display: grid; place-items: center; margin-bottom: 9px;
}
.pgs-kpi-k { font-size: 10.5px; color: var(--muted); }
.pgs-kpi-v { font-family: 'Inter', monospace; font-weight: 800; font-size: 18px; margin-top: 3px; letter-spacing: -.4px; }
.pgs-kpi-d { font-size: 10px; font-weight: 700; margin-top: 5px; display: inline-flex; align-items: center; gap: 3px; }

.pgs-2col { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.pgs-3col { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }

.pgs-week { display: flex; align-items: flex-end; gap: 7px; height: 96px; }
.pgs-week-col { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; }
.pgs-week-bars { display: flex; align-items: flex-end; gap: 3px; height: 68px; width: 100%; justify-content: center; }
.pgs-week-b { width: 9px; border-radius: 5px 5px 2px 2px; transition: height .6s cubic-bezier(.22,1,.36,1); }
.pgs-week-l { font-size: 9.5px; color: var(--muted); }
.pgs-week-l.today { color: var(--yellow); font-weight: 800; }

.pgs-legend { display: flex; gap: 14px; justify-content: center; font-size: 10px; color: var(--muted); }
.pgs-legend i { width: 8px; height: 8px; border-radius: 3px; display: inline-block; margin-right: 5px; }

.pgs-item {
  display: flex; align-items: center; gap: 11px;
  padding: 12px 13px; border-radius: var(--r-sm);
  border: 1px solid var(--border);
  background: rgba(255,255,255,0.035);
  margin-bottom: 8px;
  transition: transform .16s ease, background .16s ease, border-color .16s ease;
}
.pgs-item:hover { transform: translateX(2px); background: rgba(255,255,255,0.06); border-color: rgba(255,255,255,0.16); }
.pgs-item-ico { width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center; flex: none; font-size: 17px; }

.pgs-alert {
  display: flex; align-items: center; gap: 11px;
  padding: 13px; border-radius: var(--r);
  border: 1px solid rgba(255,201,60,0.28);
  background: linear-gradient(120deg, rgba(255,201,60,0.12), rgba(255,201,60,0.03));
  margin-bottom: 9px; width: 100%; text-align: left; cursor: pointer;
  color: var(--text); font-family: inherit;
  transition: transform .16s ease, box-shadow .18s ease;
}
.pgs-alert:hover { transform: translateY(-2px); box-shadow: 0 12px 26px rgba(0,0,0,0.4); }
.pgs-alert.danger { border-color: rgba(255,92,122,0.3); background: linear-gradient(120deg, rgba(255,92,122,0.12), rgba(255,92,122,0.03)); }

.pgs-table { border-radius: var(--r); border: 1px solid var(--border); overflow: hidden; }
.pgs-tr { display: flex; align-items: center; padding: 11px 13px; font-size: 11.5px; border-bottom: 1px solid rgba(255,255,255,0.05); }
.pgs-tr:nth-child(even) { background: rgba(255,255,255,0.018); }
.pgs-th { font-size: 10px; color: var(--muted); font-weight: 600; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); }

.pgs-empty { text-align: center; padding: 26px 12px; color: var(--muted); font-size: 12.5px; }

/* ---------- ส่วนหัว / เมนู ---------- */
.pgs-header {
  position: sticky; top: 0; z-index: 30;
  background: rgba(9,11,20,0.72);
  backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
  border-bottom: 1px solid rgba(255,255,255,0.07);
}
.pgs-nav {
  position: fixed; bottom: 0; left: 50%; transform: translateX(-50%);
  width: 100%; max-width: 480px; z-index: 30;
  background: rgba(9,11,20,0.82);
  backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px);
  border-top: 1px solid rgba(255,255,255,0.07);
}
.pgs-nav-btn { transition: color .18s ease, transform .18s ease; }
.pgs-nav-btn:active { transform: scale(.93); }

/* ---------- ป๊อปอัป / ชีต ---------- */
.pgs-overlay { background: rgba(5,7,14,0.72) !important; backdrop-filter: blur(6px); }
.pgs-sheet {
  background: linear-gradient(180deg, rgba(23,26,40,0.97), rgba(15,18,32,0.98)) !important;
  border: 1px solid rgba(255,255,255,0.1) !important;
  box-shadow: 0 -14px 44px rgba(0,0,0,0.6) !important;
}

/* ---------- ทอสต์ / โหลดดิ้ง ---------- */
.pgs-toast {
  position: fixed; left: 50%; bottom: 92px; transform: translateX(-50%);
  z-index: 90;
  padding: 11px 18px; border-radius: 999px;
  background: rgba(20,23,38,0.95);
  border: 1px solid rgba(255,255,255,0.13);
  backdrop-filter: blur(12px);
  box-shadow: 0 14px 34px rgba(0,0,0,0.55);
  font-size: 13px; font-weight: 600;
  animation: pgs-pop .3s cubic-bezier(.22,1,.36,1);
}
@keyframes pgs-pop { from { opacity: 0; transform: translate(-50%, 12px); } to { opacity: 1; transform: translate(-50%, 0); } }
.pgs-ball { border-radius: 50%; background: var(--grad-red); box-shadow: 0 0 30px rgba(255,92,122,0.4); }

.pgs-anim { animation: pgs-rise .42s cubic-bezier(.22,1,.36,1) both; }
@keyframes pgs-rise { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }

/* ---------- จอกว้าง ---------- */
@media (min-width: 980px) {
  .pgs-root { max-width: 1160px; }
  .pgs-scroll { max-width: 1160px; margin: 0 auto; padding: 24px 26px 110px; }
  .pgs-nav { max-width: 1160px; border-radius: 22px 22px 0 0; border-left: 1px solid rgba(255,255,255,0.07); border-right: 1px solid rgba(255,255,255,0.07); }
  .pgs-panel { max-width: 1160px !important; }
  .pgs-dash { display: grid; grid-template-columns: 1.08fr 0.92fr; gap: 24px; align-items: start; }
  .pgs-dash > .pgs-col:last-child { border-left: 1px solid rgba(255,255,255,0.07); padding-left: 24px; }
  .pgs-greet-title { font-size: 28px; }
  .pgs-hero { padding: 26px; }
  .pgs-hero-num { font-size: 46px; }
  .pgs-kpis { grid-template-columns: repeat(4, 1fr); }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: .001ms !important; transition-duration: .001ms !important; }
}
`}</style>
  );
}
