// OpsDesk — IT Asset & Helpdesk (vanilla JS, tanpa backend; data disimpan di localStorage)
"use strict";

const SLA = { // jam: respon pertama, penyelesaian
  P1: { label: "Kritis — layanan utama mati, banyak user terdampak", response: 0.25, resolve: 4 },
  P2: { label: "Tinggi — fungsi penting terganggu, ada workaround terbatas", response: 1, resolve: 8 },
  P3: { label: "Sedang — satu user/fungsi non-kritis terganggu", response: 4, resolve: 24 },
  P4: { label: "Rendah — permintaan layanan / pertanyaan", response: 8, resolve: 72 },
};
const KEY = "opsdesk.v1";
const H = 3600e3, D = 24 * H;
const $ = (s) => document.querySelector(s);
const fmtRp = (n) => "Rp " + Number(n).toLocaleString("id-ID");
const fmtDate = (t) => new Date(t).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function seed() {
  const now = Date.now();
  const assets = [
    ["ABC-LT-0101", "Laptop", "Lenovo ThinkPad T14 Gen 4", "Andi", "In Use", -400, 330, 18500000],
    ["ABC-LT-0102", "Laptop", "Dell Latitude 5440", "Sari", "In Use", -700, 30, 16200000],
    ["ABC-LT-0103", "Laptop", "MacBook Air M2", "Nadia", "Repair", -300, 430, 19000000],
    ["ABC-DT-0201", "Desktop", "HP ProDesk 400 G9", "Finance", "In Use", -900, -170, 11000000],
    ["ABC-SV-0301", "Server", "Dell PowerEdge R650", "Data Center", "In Use", -600, 495, 145000000],
    ["ABC-NW-0401", "Network", "FortiGate 60F", "Kantor Pusat", "In Use", -500, 60, 21000000],
    ["ABC-NW-0402", "Network", "Ubiquiti UniFi U6 Pro", "Lantai 2", "In Use", -200, 530, 2900000],
    ["ABC-PR-0501", "Printer", "Epson L15150", "Admin", "In Use", -800, -70, 12500000],
    ["ABC-LC-0601", "License", "Microsoft 365 Business (25 seat)", "Semua", "In Use", -120, 245, 52000000],
    ["ABC-LT-0104", "Laptop", "Lenovo ThinkPad E14", "", "In Stock", -30, 700, 12800000],
  ].map(([tag, type, model, owner, status, p, w, cost], i) => ({
    id: "A" + (i + 1), tag, type, model, owner, status, purchased: now + p * D, warranty: now + w * D, cost,
  }));
  const tickets = [
    ["VPN kantor tidak bisa connect", "Andi", "Network", "P2", "ABC-NW-0401", "Rizky", "Open", -5],
    ["Email tidak sinkron di Outlook", "Sari", "Software", "P3", "ABC-LT-0102", "Dewi", "In Progress", -20],
    ["Server ERP down", "Finance", "Hardware", "P1", "ABC-SV-0301", "Bagas", "Resolved", -50, 3],
    ["Minta akses folder HRD", "Nadia", "Akses/Akun", "P4", "", "Dewi", "Open", -30],
    ["Laptop tidak menyala", "Nadia", "Hardware", "P3", "ABC-LT-0103", "Rizky", "In Progress", -30],
    ["Printer paper jam terus", "Admin", "Hardware", "P4", "ABC-PR-0501", "Belum ditugaskan", "Open", -2],
    ["Indikasi phishing di email direksi", "Direksi", "Keamanan", "P1", "", "Bagas", "Open", -3.5],
    ["Install Adobe Acrobat", "Andi", "Software", "P4", "ABC-LT-0101", "Dewi", "Resolved", -100, 20],
  ].map(([title, requester, category, priority, tag, assignee, status, ago, took], i) => {
    const created = now + ago * H;
    return {
      id: "INC-" + String(1001 + i), title, requester, category, priority,
      assetId: assets.find((a) => a.tag === tag)?.id || "", assignee, status, created,
      resolved: status === "Resolved" ? created + took * H : null,
    };
  });
  return { assets, tickets, seq: 1009 };
}

let db;
function load() {
  try { db = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch { db = seed(); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* storage tidak tersedia: data tetap di memori */ }
  render();
}

function slaState(t) {
  const limit = SLA[t.priority].resolve * H;
  const end = t.resolved ?? Date.now();
  const used = (end - t.created) / limit;
  if (t.status === "Resolved") return used <= 1 ? ["Tepat SLA", "ok", used] : ["Lewat SLA", "bad", used];
  if (used > 1) return ["Lewat SLA", "bad", used];
  if (used > 0.75) return ["Hampir habis", "warn", used];
  return ["Aman", "ok", used];
}
const hoursLeft = (t) => (t.created + SLA[t.priority].resolve * H - Date.now()) / H;

function bars(el, data) {
  const max = Math.max(1, ...Object.values(data));
  el.innerHTML = Object.entries(data).map(([k, v]) =>
    `<div class="bar"><span>${esc(k)}</span><i style="width:${(v / max) * 70}%"></i><em>${v}</em></div>`).join("");
}

function renderDashboard() {
  $("#today").textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const open = db.tickets.filter((t) => t.status !== "Resolved");
  const resolved = db.tickets.filter((t) => t.status === "Resolved");
  const mttr = resolved.length ? resolved.reduce((s, t) => s + (t.resolved - t.created), 0) / resolved.length / H : 0;
  const within = resolved.filter((t) => slaState(t)[1] === "ok").length;
  const breached = open.filter((t) => slaState(t)[1] === "bad").length;
  const value = db.assets.filter((a) => a.status !== "Retired").reduce((s, a) => s + Number(a.cost), 0);
  const kpis = [
    ["Tiket terbuka", open.length, ""],
    ["P1 aktif", open.filter((t) => t.priority === "P1").length, open.some((t) => t.priority === "P1") ? "bad" : "ok"],
    ["Lewat SLA (terbuka)", breached, breached ? "bad" : "ok"],
    ["Kepatuhan SLA", resolved.length ? Math.round((within / resolved.length) * 100) + "%" : "–", ""],
    ["MTTR", mttr ? mttr.toFixed(1) + " jam" : "–", ""],
    ["Nilai aset aktif", fmtRp(value), ""],
  ];
  $("#kpis").innerHTML = kpis.map(([l, v, c]) => `<div class="kpi"><small>${l}</small><b class="${c}">${v}</b></div>`).join("");

  const byPrio = { P1: 0, P2: 0, P3: 0, P4: 0 };
  open.forEach((t) => byPrio[t.priority]++);
  bars($("#chartPriority"), byPrio);
  const byStatus = {};
  db.assets.forEach((a) => (byStatus[a.status] = (byStatus[a.status] || 0) + 1));
  bars($("#chartAssets"), byStatus);

  const risky = open.filter((t) => slaState(t)[1] !== "ok").sort((a, b) => hoursLeft(a) - hoursLeft(b));
  $("#slaList").innerHTML = risky.length ? `<ul class="list">${risky.map((t) => {
    const h = hoursLeft(t);
    return `<li><span><span class="pill ${t.priority}">${t.priority}</span> ${esc(t.title)}</span><span class="${h < 0 ? "bad" : "warn"}">${h < 0 ? "lewat " + (-h).toFixed(1) : "sisa " + h.toFixed(1)} jam</span></li>`;
  }).join("")}</ul>` : `<p class="empty">Semua tiket dalam batas SLA.</p>`;

  const soon = db.assets.filter((a) => a.status !== "Retired" && a.warranty - Date.now() < 90 * D).sort((a, b) => a.warranty - b.warranty);
  $("#warrantyList").innerHTML = soon.length ? `<ul class="list">${soon.map((a) => {
    const d = Math.round((a.warranty - Date.now()) / D);
    return `<li><span>${esc(a.tag)} · ${esc(a.model)}</span><span class="${d < 0 ? "bad" : "warn"}">${d < 0 ? "habis " + -d + " hari lalu" : d + " hari lagi"}</span></li>`;
  }).join("")}</ul>` : `<p class="empty">Tidak ada.</p>`;
}

function renderTickets() {
  const q = $("#tSearch").value.toLowerCase(), st = $("#tStatus").value, pr = $("#tPrio").value;
  const rows = db.tickets
    .filter((t) => (!st || t.status === st) && (!pr || t.priority === pr) && (t.title + t.requester).toLowerCase().includes(q))
    .sort((a, b) => b.created - a.created);
  $("#ticketTable").innerHTML = `<tr><th>ID</th><th>Judul</th><th>Prioritas</th><th>Kategori</th><th>Pelapor</th><th>Teknisi</th><th>Status</th><th>SLA</th><th>Dibuat</th><th></th></tr>` +
    rows.map((t) => {
      const [s, c] = slaState(t);
      const next = t.status === "Open" ? "Mulai" : t.status === "In Progress" ? "Selesaikan" : "";
      return `<tr><td>${t.id}</td><td>${esc(t.title)}</td><td><span class="pill ${t.priority}">${t.priority}</span></td><td>${esc(t.category)}</td><td>${esc(t.requester)}</td><td>${esc(t.assignee)}</td><td>${t.status}</td><td class="${c}">${s}</td><td>${fmtDate(t.created)}</td>
      <td>${next ? `<button class="link" data-advance="${t.id}">${next}</button>` : ""}<button class="link" data-del-ticket="${t.id}">Hapus</button></td></tr>`;
    }).join("") || `<tr><td colspan="10" class="empty">Tidak ada tiket.</td></tr>`;
}

function renderAssets() {
  const q = $("#aSearch").value.toLowerCase(), ty = $("#aType").value;
  const rows = db.assets.filter((a) => (!ty || a.type === ty) && (a.tag + a.model + a.owner).toLowerCase().includes(q));
  $("#assetTable").innerHTML = `<tr><th>Tag</th><th>Tipe</th><th>Model</th><th>Pengguna</th><th>Status</th><th>Garansi</th><th>Tiket</th><th>Harga</th><th></th></tr>` +
    rows.map((a) => {
      const d = (a.warranty - Date.now()) / D;
      const n = db.tickets.filter((t) => t.assetId === a.id).length;
      return `<tr><td>${esc(a.tag)}</td><td>${a.type}</td><td>${esc(a.model)}</td><td>${esc(a.owner) || "–"}</td><td>${a.status}</td>
      <td class="${d < 0 ? "bad" : d < 90 ? "warn" : ""}">${fmtDate(a.warranty)}</td><td>${n}</td><td>${fmtRp(a.cost)}</td>
      <td><button class="link" data-del-asset="${a.id}">Hapus</button></td></tr>`;
    }).join("") || `<tr><td colspan="9" class="empty">Tidak ada aset.</td></tr>`;
  $("#assetPick").innerHTML = `<option value="">— tidak ada —</option>` + db.assets.map((a) => `<option value="${a.id}">${esc(a.tag)} · ${esc(a.model)}</option>`).join("");
}

function renderSla() {
  $("#slaTable").innerHTML = `<tr><th>Prioritas</th><th>Definisi</th><th>Respon pertama</th><th>Target selesai</th></tr>` +
    Object.entries(SLA).map(([k, v]) => `<tr><td><span class="pill ${k}">${k}</span></td><td>${v.label}</td><td>${v.response < 1 ? v.response * 60 + " menit" : v.response + " jam"}</td><td>${v.resolve} jam</td></tr>`).join("");
}

function render() { renderDashboard(); renderTickets(); renderAssets(); renderSla(); }

function exportCsv() {
  const head = ["id", "title", "priority", "category", "requester", "assignee", "status", "created", "resolved", "sla"];
  const lines = db.tickets.map((t) => [t.id, t.title, t.priority, t.category, t.requester, t.assignee, t.status,
    new Date(t.created).toISOString(), t.resolved ? new Date(t.resolved).toISOString() : "", slaState(t)[0]]
    .map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","));
  const blob = new Blob([[head.join(","), ...lines].join("\n")], { type: "text/csv" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: "tickets.csv" });
  a.click(); URL.revokeObjectURL(a.href);
}

document.addEventListener("click", (e) => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.view) {
    document.querySelectorAll(".nav").forEach((n) => n.classList.toggle("active", n === b));
    document.querySelectorAll(".view").forEach((v) => v.classList.toggle("active", v.id === "view-" + b.dataset.view));
  }
  if (b.dataset.open) $("#" + b.dataset.open).showModal();
  if (b.dataset.advance) {
    const t = db.tickets.find((x) => x.id === b.dataset.advance);
    if (t.status === "Open") t.status = "In Progress"; else { t.status = "Resolved"; t.resolved = Date.now(); }
    save();
  }
  if (b.dataset.delTicket) { db.tickets = db.tickets.filter((t) => t.id !== b.dataset.delTicket); save(); }
  if (b.dataset.delAsset) { db.assets = db.assets.filter((a) => a.id !== b.dataset.delAsset); save(); }
});
$("#ticketForm").addEventListener("submit", (e) => {
  if (e.submitter?.value !== "ok") return;
  const f = Object.fromEntries(new FormData(e.target));
  db.tickets.push({ ...f, id: "INC-" + db.seq++, status: "Open", created: Date.now(), resolved: null });
  e.target.reset(); save();
});
$("#assetForm").addEventListener("submit", (e) => {
  if (e.submitter?.value !== "ok") return;
  const f = Object.fromEntries(new FormData(e.target));
  db.assets.push({ ...f, id: "A" + Date.now(), purchased: Date.parse(f.purchased), warranty: Date.parse(f.warranty), cost: Number(f.cost) });
  e.target.reset(); save();
});
["#tSearch", "#tStatus", "#tPrio"].forEach((s) => $(s).addEventListener("input", renderTickets));
["#aSearch", "#aType"].forEach((s) => $(s).addEventListener("input", renderAssets));
$("#exportBtn").onclick = exportCsv;
$("#resetBtn").onclick = () => { db = seed(); save(); };

load(); render();
