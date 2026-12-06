# Contributing to InvoiceMatch Lab

InvoiceMatch Lab reconciles vendor invoices and payment allocations for classroom exercises and accounting workflows. If you find a case the project should handle, an example that someone else can reproduce is a good starting point.

## Share a reconciliation case

1. Check open issues before creating a new one.
2. Describe the accounting scenario and include minimal CSV input and the expected status or report row. Use fictional vendor codes, invoice numbers, and amounts.
3. Describe the result you actually got and whether you used the browser app, CLI, or Node.js API. Include the release version.

File an issue for bugs, classroom feedback, or a public integration that would help others learn how to use the package. [Open an issue](https://github.com/valmdnif/invoicematch-lab/issues/new)

## Make a pull request

1. Fork the repository and work in a branch.
2. Keep changes to matching rules in `reconcile.js` so the browser, CLI, and API share the same behavior.
3. Add a reproducible test for a changed rule or CLI behavior. Run `npm test` on Node.js 22 or newer.
4. For browser changes, also open `index.html` and run the demo once.
5. Open a pull request with the issue or scenario, the expected outcome, and your test results.

### Possible first contributions

- Write a worked classroom example that demonstrates partial payments over more than one period.
- Add a regression case for unusual CSV files exported by your spreadsheet application.
- Try the CLI in a public accounting exercise and report any friction with the instructions.
