"use strict";

const platforms = ["Meta", "Google Ads", "TikTok"];
// All values are synthetic USD whole dollars. Each row represents one booking ID.
const months = {
  "2026-10": {
    spend: [95, 115, 60],
    bookings: [
      ["B201", "03", 120, 0, ["Meta", "Google Ads"]],
      ["B202", "05", 180, 0, ["Google Ads"]],
      ["B203", "08", 90, 90, ["Meta"]],
      ["B204", "11", 150, 30, ["TikTok"]],
      ["B205", "15", 240, 0, []],
      ["B206", "16", 0, 0, []],
      ["B207", "22", 200, 0, ["Meta"]],
      ["B208", "27", 110, 0, ["Google Ads", "TikTok"]]
    ]
  },
  "2026-09": {
    spend: [80, 100, 40],
    bookings: [
      ["B101", "02", 100, 0, ["Meta"]],
      ["B102", "06", 140, 0, ["Google Ads", "TikTok"]],
      ["B103", "09", 160, 0, []],
      ["B104", "17", 100, 20, ["TikTok"]],
      ["B105", "21", 180, 0, ["Google Ads"]],
      ["B106", "29", 80, 80, ["Meta"]]
    ]
  }
};
const money = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: 0
});
const byId = id => document.getElementById(id);
let selectedFilter = "all";

function records() {
  const month = byId("month").value;
  return months[month].bookings.map(([id, day, collected, refunded, claims]) => ({
    id, date: month + "-" + day, collected, refunded, claims, net: collected - refunded
  }));
}

function filteredRecords() {
  const matches = {
    all: () => true,
    overlap: row => row.claims.length > 1,
    refund: row => row.refunded > 0,
    unclaimed: row => row.collected > 0 && row.claims.length === 0
  };
  return records().filter(matches[selectedFilter]);
}

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function tableRow(cells) {
  const tr = document.createElement("tr");
  tr.append(...cells.map(value => element("td", value)));
  return tr;
}

function renderLedger() {
  const visible = filteredRecords();
  byId("count").textContent = visible.length + " of " + records().length + " bookings";
  byId("bookings").replaceChildren(...visible.map(row => tableRow([
    row.id, row.date, row.claims.join(" + ") || (row.collected ? "Unclaimed" : "Cancelled"),
    money.format(row.collected), money.format(row.refunded), money.format(row.net)
  ])));
  for (const button of document.querySelectorAll("[data-filter]")) {
    button.setAttribute("aria-pressed", String(button.dataset.filter === selectedFilter));
  }
}

function renderMonth() {
  const month = months[byId("month").value];
  const rows = records();
  const sum = fn => rows.reduce((total, row) => total + fn(row), 0);
  const claims = sum(row => row.claims.length * row.collected);
  const overlap = sum(row => Math.max(0, row.claims.length - 1) * row.collected);
  const unclaimed = sum(row => row.claims.length === 0 ? row.collected : 0);
  const refunds = sum(row => row.refunded);
  const net = sum(row => row.net);
  byId("net").textContent = money.format(net);
  byId("claims").textContent = money.format(claims);
  byId("spend").textContent = money.format(month.spend.reduce((a, b) => a + b, 0));
  byId("sales-note").textContent = money.format(sum(row => row.collected)) + " collected · " + money.format(refunds) + " refunded";
  const adjustments = [
    ["Platform claims", money.format(claims)],
    ["Remove overlapping claims", "−" + money.format(overlap)],
    ["Add unclaimed sales", "+" + money.format(unclaimed)],
    ["Deduct refunds", "−" + money.format(refunds)],
    ["Sales after refunds", money.format(net)]
  ];
  byId("bridge").replaceChildren(...adjustments.map(([label, value]) => {
    const pair = document.createElement("div");
    pair.append(element("dt", label), element("dd", value));
    return pair;
  }));
  byId("channels").replaceChildren(...platforms.map((platform, i) => tableRow([
    platform, money.format(sum(row => row.claims.includes(platform) ? row.collected : 0)),
    money.format(month.spend[i])
  ])));
  renderLedger();
}

byId("month").addEventListener("change", renderMonth);
for (const button of document.querySelectorAll("[data-filter]")) {
  button.addEventListener("click", () => {
    selectedFilter = button.dataset.filter;
    renderLedger();
  });
}
byId("download").addEventListener("click", () => {
  const headings = ["Booking ID", "Date", "Claiming platforms", "Collected USD", "Refunded USD", "Net sales USD"];
  const rows = filteredRecords().map(row => [row.id, row.date, row.claims.join(" + "), row.collected, row.refunded, row.net]);
  const csv = [headings, ...rows].map(row => row.join(",")).join("\r\n") + "\r\n";
  const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
  const link = document.createElement("a");
  link.href = url;
  link.download = "booking-ledger-" + byId("month").value + "-" + selectedFilter + ".csv";
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
});
renderMonth();
byId("report").hidden = false;
