"use strict";

const InvoiceMatch = (() => {
  const columns = {
    invoices: ["vendor", "invoice_number", "invoice_amount"],
    payments: ["payment_reference", "vendor", "invoice_number", "allocated_amount"],
  };

  const demo = {
    invoices: `vendor,invoice_number,invoice_amount
ATLAS,INV-014,4250000
ATLAS,INV-015,1750000
MERAPI,INV-028,3200000
MERAPI,INV-029,2400000
SAGARA,INV-014,980000
SAGARA,INV-033,1700000
SAGARA,INV-033,1700000`,
    payments: `payment_reference,vendor,invoice_number,allocated_amount
TRF-001,ATLAS,INV-014,4250000
TRF-001,ATLAS,INV-015,1750000
TRF-002,MERAPI,INV-028,1000000
TRF-003,MERAPI,INV-028,500000
TRF-003,MERAPI,INV-029,2500000
TRF-004,SAGARA,INV-033,1700000
TRF-005,ATLAS,INV-099,750000
TRF-006,ATLAS,,125000`,
  };

  function parseCsv(text) {
    const source = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const header = source.split("\n").find((line) => line.trim()) ?? "";
    const unquotedHeader = header.replace(/"(?:[^"]|"")*"/g, "");
    const delimiter = unquotedHeader.includes(";") ? ";" : ",";
    const records = [];
    let record = [];
    let field = "";
    let state = "start";

    for (let i = 0; i <= source.length; i++) {
      const character = source[i] ?? "\n";
      if (state === "quoted") {
        if (character !== '"') {
          field += character;
        } else if (source[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          state = "closed";
        }
        continue;
      }
      if (character === delimiter || character === "\n") {
        record.push(field);
        field = "";
        state = "start";
        if (character === "\n") {
          if (record.some((value) => value.trim())) records.push(record);
          record = [];
        }
      } else if (character === '"' && state === "start") {
        state = "quoted";
      } else if (state === "closed" || character === '"') {
        throw new Error("Tanda kutip CSV tidak valid.");
      } else {
        state = "plain";
        field += character;
      }
    }
    if (state === "quoted") throw new Error("Ada tanda kutip CSV yang belum ditutup.");
    return records;
  }

  function readRows(text, type) {
    const label = type === "invoices" ? "CSV invoice" : "CSV pembayaran";
    let records;
    try {
      records = parseCsv(text);
    } catch (error) {
      throw new Error(`${label}: ${error.message}`);
    }
    const [header = [], ...rows] = records;
    const names = header.map((value) => value.trim().toLowerCase());
    const required = columns[type];
    if (new Set(names).size !== names.length || !required.every((name) => names.includes(name))) {
      throw new Error(`${label}: gunakan header ${required.join(", ")} tanpa duplikasi kolom.`);
    }
    if (type === "invoices" && rows.length === 0) {
      throw new Error("CSV invoice harus berisi minimal satu baris data.");
    }
    const positions = required.map((name) => names.indexOf(name));
    return rows.map((values, index) => {
      const location = `${label}, baris data ${index + 1}`;
      if (values.length !== names.length) throw new Error(`${location}: jumlah kolom tidak sesuai.`);
      const data = Object.fromEntries(required.map((name, i) => [name, values[positions[i]].trim()]));
      const amount = values[positions.at(-1)].trim();
      if (!/^\d+$/.test(amount) || BigInt(amount) === 0n) {
        throw new Error(`${location}: nominal harus berupa rupiah bulat positif, misalnya 4250000.`);
      }
      if (!data.vendor) throw new Error(`${location}: kode vendor wajib diisi.`);
      if (type === "invoices" && !data.invoice_number) {
        throw new Error(`${location}: nomor invoice wajib diisi.`);
      }
      return {
        vendor: data.vendor,
        invoiceNumber: data.invoice_number,
        reference: data.payment_reference ?? "",
        amount: BigInt(amount),
        row: index + 1,
      };
    });
  }

  function invoiceKey(row) {
    return JSON.stringify([row.vendor.toUpperCase(), row.invoiceNumber.toUpperCase()]);
  }

  function allocationKey(row) {
    return JSON.stringify([invoiceKey(row), row.reference.toUpperCase()]);
  }

  function countBy(rows, keyFor) {
    const counts = new Map();
    for (const row of rows) {
      const key = keyFor(row);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }

  function reconcile(invoiceCsv, paymentCsv) {
    const invoices = readRows(invoiceCsv, "invoices");
    const payments = readRows(paymentCsv, "payments");
    const invoiceCounts = countBy(invoices, invoiceKey);
    const allocationCounts = countBy(payments, allocationKey);
    const applied = new Map();
    const review = new Set();
    const exceptions = [];

    for (const payment of payments) {
      const key = invoiceKey(payment);
      const count = invoiceCounts.get(key);
      let reason;
      if (!payment.reference) reason = "Referensi pembayaran kosong";
      else if (!payment.invoiceNumber) reason = "Nomor invoice kosong";
      else if (!count) reason = "Invoice tidak ditemukan";
      else if (count > 1) reason = "Invoice duplikat";
      else if (allocationCounts.get(allocationKey(payment)) > 1) reason = "Alokasi pembayaran duplikat";

      if (reason) {
        exceptions.push({ ...payment, reason });
        if (count === 1) review.add(key);
        continue;
      }
      const entry = applied.get(key) ?? { amount: 0n, references: [] };
      entry.amount += payment.amount;
      entry.references.push(payment.reference);
      applied.set(key, entry);
    }

    const rows = invoices.map((invoice) => {
      const key = invoiceKey(invoice);
      if (invoiceCounts.get(key) > 1) {
        return { ...invoice, status: "duplicate", paid: null, difference: null, references: [] };
      }
      const entry = applied.get(key);
      const paid = entry?.amount ?? 0n;
      const difference = invoice.amount - paid;
      let status = "matched";
      if (review.has(key)) status = "review";
      else if (paid === 0n) status = "unpaid";
      else if (difference > 0n) status = "partial";
      else if (difference < 0n) status = "overpaid";
      return { ...invoice, status, paid, difference, references: entry?.references ?? [] };
    });
    return { rows, exceptions };
  }

  function csvCell(value) {
    if (typeof value === "bigint" || typeof value === "number") return String(value);
    let field = String(value ?? "");
    // Keep spreadsheet applications from interpreting text fields as formulas.
    if (/^[\s\uFEFF]*[=+\-@]/u.test(field) || /^[\t\r\n]/.test(field)) field = "'" + field;
    return '"' + field.replaceAll('"', '""') + '"';
  }

  function reportCsv({ rows, exceptions }) {
    const records = [
      ["record_type", "source_row", "vendor", "invoice_number", "payment_references", "status",
        "invoice_amount", "applied_amount", "invoice_minus_applied", "excluded_amount"],
      ...rows.map((row) => [
        "invoice", row.row, row.vendor, row.invoiceNumber, row.references.join(" | "), row.status,
        row.amount, row.paid, row.difference, null,
      ]),
      ...exceptions.map((row) => [
        "payment_exception", row.row, row.vendor, row.invoiceNumber, row.reference, row.reason,
        null, null, null, row.amount,
      ]),
    ];
    return records.map((record) => record.map(csvCell).join(",")).join("\r\n") + "\r\n";
  }

  return { reconcile, reportCsv, demo };
})();

if (typeof module !== "undefined" && module.exports) module.exports = InvoiceMatch;
