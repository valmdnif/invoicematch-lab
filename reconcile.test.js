"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");
const { reconcile, reportCsv, demo } = require("./reconcile");

const invoiceHeader = "vendor,invoice_number,invoice_amount\n";
const paymentHeader = "payment_reference,vendor,invoice_number,allocated_amount\n";

test("reconciles combined payments, partial payments, and an overpayment", () => {
  const { rows, exceptions } = reconcile(demo.invoices, demo.payments);
  assert.deepEqual(rows.map((row) => row.status), [
    "matched", "matched", "partial", "overpaid", "unpaid", "duplicate", "duplicate",
  ]);
  assert.deepEqual(rows[0].references, ["TRF-001"]);
  assert.deepEqual(rows[1].references, ["TRF-001"]);
  assert.equal(rows[2].paid, 1500000n);
  assert.equal(rows[2].difference, 1700000n);
  assert.equal(rows[3].difference, -100000n);
  assert.equal(rows[4].paid, 0n);
  assert.equal(rows[5].paid, null);
  assert.equal(exceptions.length, 3);
  assert.deepEqual(exceptions.map((row) => row.reason), [
    "Invoice duplikat", "Invoice tidak ditemukan", "Nomor invoice kosong",
  ]);
});

test("excludes both copies of a repeated allocation and flags the invoice", () => {
  const { rows, exceptions } = reconcile(
    invoiceHeader + "ABC,001,10000",
    paymentHeader + "PAY-1,abc,001,10000\n pay-1 ,ABC,001,10000\nPAY-2,ABC,001,10000",
  );
  assert.equal(rows[0].status, "review");
  assert.equal(rows[0].paid, 10000n);
  assert.equal(exceptions.length, 2);
});

test("supports Excel-style semicolons, quoting, UTF-8 BOM, and CRLF", () => {
  const invoices = '\uFEFFvendor;invoice_number;invoice_amount\r\n"Vendor ""A""; X";0042;10000\r\n';
  const payments = 'payment_reference;vendor;invoice_number;allocated_amount\nX;"Vendor ""A""; X";0042;10000';
  assert.equal(reconcile(invoices, payments).rows[0].status, "matched");
});

test("rejects non-integer amounts, malformed CSV, and unexpected column counts", () => {
  assert.throws(() => reconcile(invoiceHeader + "ABC,001,1000.50", paymentHeader), /rupiah bulat/);
  assert.throws(() => reconcile(invoiceHeader + '"ABC,001,1000', paymentHeader), /tanda kutip/);
  assert.throws(() => reconcile(invoiceHeader + "ABC,001,1000,50", paymentHeader), /jumlah kolom/);
});

test("exports exceptions, numeric negative balances, and formula-safe text", () => {
  const result = reconcile(
    invoiceHeader + '"=2+2",001,1000',
    paymentHeader + 'PAY-1,"=2+2",001,2000\nPAY-2,ABC,004,1000',
  );
  const csv = reportCsv(result);
  assert.match(csv, /"'=2\+2"/);
  assert.match(csv, /,1000,2000,-1000,/);
  assert.match(csv, /"payment_exception".*"Invoice tidak ditemukan".*,1000/);
});
