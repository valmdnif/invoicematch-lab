#!/usr/bin/env node
"use strict";

const { readFileSync, writeFileSync } = require("node:fs");
const { reconcile, reportCsv } = require("./reconcile.js");

const usage = "Usage: invoicematch <invoices.csv> <payment-allocations.csv> [--output report.csv]";
const args = process.argv.slice(2);
const hasOutput = args.length === 4 && args[2] === "--output" && args[3] !== "";

function readCsv(filename) {
  const bytes = readFileSync(filename);
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error(`${filename}: expected a UTF-8 CSV file.`);
  }
}

if (args.length === 1 && ["-h", "--help"].includes(args[0])) {
  process.stdout.write(usage + "\n");
} else if (args.length !== 2 && !hasOutput) {
  process.stderr.write(usage + "\n");
  process.exitCode = 2;
} else {
  try {
    const result = reconcile(readCsv(args[0]), readCsv(args[1]));
    const csv = "\uFEFF" + reportCsv(result);
    if (hasOutput) writeFileSync(args[3], csv, { encoding: "utf8", flag: "wx" });
    else process.stdout.write(csv);
  } catch (error) {
    process.stderr.write(`invoicematch: ${error.message}\n`);
    process.exitCode = 1;
  }
}
