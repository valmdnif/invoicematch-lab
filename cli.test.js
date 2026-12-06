"use strict";

const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const test = require("node:test");
const { demo, reconcile, reportCsv } = require(".");

const cli = join(__dirname, "cli.js");

test("CLI exports the same complete report as the package API", (context) => {
  const workspace = mkdtempSync(join(tmpdir(), "invoicematch-"));
  context.after(() => rmSync(workspace, { recursive: true, force: true }));
  const invoices = join(workspace, "invoice list.csv");
  const payments = join(workspace, "payment allocations.csv");
  writeFileSync(invoices, demo.invoices);
  writeFileSync(payments, demo.payments);
  const result = spawnSync(process.execPath, [cli, invoices, payments], { encoding: "utf8" });
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  assert.equal(result.stdout, "\uFEFF" + reportCsv(reconcile(demo.invoices, demo.payments)));
});

test("CLI prints usage and returns a separate status for missing arguments", () => {
  const help = spawnSync(process.execPath, [cli, "--help"], { encoding: "utf8" });
  const missing = spawnSync(process.execPath, [cli], { encoding: "utf8" });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /^Usage: invoicematch/);
  assert.equal(missing.status, 2);
  assert.match(missing.stderr, /^Usage: invoicematch/);
});

test("CLI writes a UTF-8 report without overwriting an existing output", (context) => {
  const workspace = mkdtempSync(join(tmpdir(), "invoicematch-"));
  context.after(() => rmSync(workspace, { recursive: true, force: true }));
  const invoices = join(workspace, "invoices.csv");
  const payments = join(workspace, "payments.csv");
  const report = join(workspace, "report.csv");
  writeFileSync(invoices, demo.invoices);
  writeFileSync(payments, demo.payments);
  const args = [cli, invoices, payments, "--output", report];
  assert.equal(spawnSync(process.execPath, args).status, 0);
  assert.equal(readFileSync(report, "utf8"), "\uFEFF" + reportCsv(reconcile(demo.invoices, demo.payments)));
  assert.equal(spawnSync(process.execPath, args).status, 1);
});

test("CLI leaves stdout empty when the input is invalid UTF-8", (context) => {
  const workspace = mkdtempSync(join(tmpdir(), "invoicematch-"));
  context.after(() => rmSync(workspace, { recursive: true, force: true }));
  const invoices = join(workspace, "invoices.csv");
  const payments = join(workspace, "payments.csv");
  writeFileSync(invoices, Buffer.from([0xff]));
  writeFileSync(payments, demo.payments);
  const result = spawnSync(process.execPath, [cli, invoices, payments], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.equal(result.stdout, "");
  assert.match(result.stderr, /UTF-8/);
});
