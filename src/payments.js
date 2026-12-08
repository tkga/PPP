// เก็บ "รายการรับเงินแต่ละครั้ง" แยกจากวันที่สร้างออเดอร์
// ตัวอย่าง: ซื้อ 12 ก.ย. ราคา 1,000 จ่าย 200 วันที่ 12 ก.ย.
//   แล้วมาจ่ายส่วนที่เหลือ 800 วันที่ 5 ต.ค.
//   -> รายรับเดือน ก.ย. = 200 และ รายรับเดือน ต.ค. = 800 (ไม่กระจายไป ก.ย.)

export function todayISO() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function uid(prefix = "pay") {
  return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

// ยอดที่รับแล้วของออเดอร์ (ตามสถานะปัจจุบัน)
export function paidAmountOf(order) {
  if (!order) return 0;
  const pa = order.paidAmount;
  if (pa !== undefined && pa !== null && pa !== "") {
    const n = Number(pa);
    if (Number.isFinite(n)) {
      if (order.paymentStatus === "paid" && n === 0) return Number(order.price) || 0;
      return n;
    }
  }
  return order.paymentStatus === "paid" ? Number(order.price) || 0 : 0;
}

// รายการรับเงินของออเดอร์ — รองรับออเดอร์เก่าที่ยังไม่มีฟิลด์ payments
export function paymentsOf(order) {
  if (!order) return [];
  if (Array.isArray(order.payments) && order.payments.length > 0) {
    return order.payments
      .map(p => ({ id: p.id || uid(), date: (p.date || "").slice(0, 10), amount: Number(p.amount) || 0, note: p.note || "" }))
      .filter(p => p.amount > 0);
  }
  const amt = paidAmountOf(order);
  if (amt <= 0) return [];
  return [{ id: "legacy", date: (order.paidDate || order.createdAt || "").slice(0, 10), amount: amt, note: "" }];
}

// ปรับรายการรับเงินให้ตรงกับยอดใหม่ที่เพิ่งบันทึก
export function reconcilePayments(oldOrder, newOrder) {
  const today = todayISO();
  const base = paymentsOf(oldOrder).map(p => ({ ...p }));
  const target = paidAmountOf(newOrder);
  const current = base.reduce((s, p) => s + p.amount, 0);
  const delta = Math.round((target - current) * 100) / 100;

  const oldPrice = Number(oldOrder?.price) || 0;
  const newPrice = Number(newOrder.price) || 0;
  const priceChanged = oldPrice !== newPrice;
  const bothPaid = oldOrder?.paymentStatus === "paid" && newOrder.paymentStatus === "paid";
  const priceEdit = priceChanged && bothPaid && Math.abs(delta - (newPrice - oldPrice)) < 0.01;

  let payments = base;
  if (delta > 0.009) {
    if (priceEdit) {
      payments = base.map(p => ({ ...p }));
      payments[payments.length - 1].amount = Math.round((payments[payments.length - 1].amount + delta) * 100) / 100;
    } else {
      let date = today;
      if (!oldOrder) date = (newOrder.paidDate || "").slice(0, 10) || today;
      else if (newOrder.paidDate && newOrder.paidDate !== oldOrder.paidDate) date = newOrder.paidDate.slice(0, 10);
      payments = [...base, { id: uid(), date, amount: delta, note: "" }];
    }
  } else if (delta < -0.009) {
    let need = -delta;
    payments = base.map(p => ({ ...p }));
    for (let i = payments.length - 1; i >= 0 && need > 0.009; i--) {
      const take = Math.min(payments[i].amount, need);
      payments[i].amount = Math.round((payments[i].amount - take) * 100) / 100;
      need = Math.round((need - take) * 100) / 100;
    }
    payments = payments.filter(p => p.amount > 0.009);
  }

  const lastDate = payments.length ? payments[payments.length - 1].date : "";
  return { ...newOrder, payments, paidDate: lastDate || newOrder.paidDate || "" };
}

// รายรับทั้งหมด (นับตามวันที่รับเงินจริง)
export function allIncomeEntries(data) {
  const out = [];
  (data?.orders || []).forEach(o => {
    if (!o || o.cancelled) return;
    paymentsOf(o).forEach(p => {
      if (!p.date) return;
      out.push({ date: p.date, amount: p.amount });
    });
  });
  (data?.manualTx || []).forEach(t => {
    const d = (t.date || "").slice(0, 10);
    if (!d || t.type !== "income") return;
    out.push({ date: d, amount: Number(t.amount) || 0 });
  });
  return out;
}

// รายจ่ายทั้งหมด
export function allExpenseEntries(data) {
  const out = [];
  (data?.manualTx || []).forEach(t => {
    const d = (t.date || "").slice(0, 10);
    if (!d || t.type !== "expense") return;
    out.push({ date: d, amount: Number(t.amount) || 0 });
  });
  (data?.investmentHistory || []).forEach(h => {
    const d = (h.date || "").slice(0, 10);
    if (!d) return;
    out.push({ date: d, amount: Number(h.amount) || 0 });
  });
  return out;
}
