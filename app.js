"use strict";

const { reconcile, reportCsv, demo } = InvoiceMatch;
const byId = (id) => document.getElementById(id);
const currency = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});
const statuses = {
  matched: "Cocok",
  partial: "Kurang bayar",
  unpaid: "Belum dibayar",
  overpaid: "Lebih bayar",
  duplicate: "Invoice duplikat",
  review: "Perlu ditinjau",
};
let result;

function rupiah(amount) {
  return amount === null ? "—" : currency.format(amount);
}

function rowWithCells(values) {
  const row = document.createElement("tr");
  for (const value of values) row.insertCell().textContent = value;
  return row;
}

function renderInvoices() {
  const filter = byId("filter").value;
  const list = result.rows.filter((row) => filter === "all" || row.status === filter);
  const body = byId("invoice-rows");
  body.replaceChildren();
  if (list.length === 0) {
    const row = rowWithCells(["Tidak ada invoice dengan status ini."]);
    row.cells[0].colSpan = 7;
    body.append(row);
    return;
  }
  const fragment = document.createDocumentFragment();
  for (const invoice of list) {
    const row = rowWithCells([
      invoice.vendor, invoice.invoiceNumber, rupiah(invoice.amount), rupiah(invoice.paid),
      rupiah(invoice.difference), "", invoice.references.join(", ") || "—",
    ]);
    for (const index of [2, 3, 4]) row.cells[index].className = "amount";
    row.cells[1].className = "identifier";
    const status = document.createElement("span");
    status.className = "status " + invoice.status;
    status.textContent = statuses[invoice.status];
    row.cells[5].append(status);
    fragment.append(row);
  }
  body.append(fragment);
}

function showResult(nextResult, source) {
  result = nextResult;
  byId("result-source").textContent = source;
  byId("filter").value = "all";
  const matched = result.rows.filter((row) => row.status === "matched").length;
  byId("invoice-count").textContent = result.rows.length;
  byId("matched-count").textContent = matched;
  byId("review-count").textContent = result.rows.length - matched;
  byId("exception-count").textContent = result.exceptions.length;
  const fragment = document.createDocumentFragment();
  for (const payment of result.exceptions) {
    const row = rowWithCells([
      payment.reference || "—", payment.vendor, payment.invoiceNumber || "—", rupiah(payment.amount),
      payment.reason, payment.row,
    ]);
    row.cells[3].className = "amount";
    fragment.append(row);
  }
  byId("exception-rows").replaceChildren(fragment);
  byId("exceptions").hidden = result.exceptions.length === 0;
  renderInvoices();
  byId("results").hidden = false;
}

function showMessage(message, error = false) {
  const target = byId("message");
  target.hidden = !message;
  target.textContent = message;
  target.classList.toggle("error", error);
}

function loadDemo() {
  byId("import").reset();
  showMessage("");
  showResult(reconcile(demo.invoices, demo.payments), "Data contoh dengan vendor dan transaksi fiktif.");
}

function download(name, csv) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function readFile(file) {
  const buffer = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer);
  } catch {
    throw new Error(`Simpan ${file.name} sebagai CSV UTF-8, lalu pilih ulang file.`);
  }
}

byId("import").addEventListener("submit", async (event) => {
  event.preventDefault();
  const invoiceInput = byId("invoice-file");
  const paymentInput = byId("payment-file");
  const invoiceFile = invoiceInput.files[0];
  const paymentFile = paymentInput.files[0];
  if (!invoiceFile || !paymentFile) return;

  const controls = [invoiceInput, paymentInput, byId("run"), byId("demo")];
  controls.forEach((control) => { control.disabled = true; });
  byId("results").hidden = true;
  showMessage("Memproses data…");
  try {
    const [invoiceCsv, paymentCsv] = await Promise.all([readFile(invoiceFile), readFile(paymentFile)]);
    showResult(reconcile(invoiceCsv, paymentCsv), `${invoiceFile.name} + ${paymentFile.name}`);
    showMessage("Rekonsiliasi selesai. Lihat hasil di bawah.");
  } catch (error) {
    showMessage(error.message, true);
  } finally {
    controls.forEach((control) => { control.disabled = false; });
  }
});

byId("filter").addEventListener("change", renderInvoices);
byId("demo").addEventListener("click", loadDemo);
byId("sample-invoices").addEventListener("click", () => download("contoh-invoice.csv", demo.invoices));
byId("sample-payments").addEventListener("click", () => download("contoh-pembayaran.csv", demo.payments));
byId("export").addEventListener("click", () => download("hasil-rekonsiliasi.csv", reportCsv(result)));
document.querySelector('a[href="#format"]').addEventListener("click", () => { byId("format").open = true; });
loadDemo();
