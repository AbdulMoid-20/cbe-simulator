// Batch 2 simulator practice questions (NOT ICMA past-paper questions).
// Every figure is computed below; scripts/seed-o1-questions.js validates each item before insert.
const R = n => `Rs. ${n.toLocaleString('en-US')}`;
const K = ['A', 'B', 'C', 'D'];
const mcq = (ch, topic, difficulty, stem, opts, correct, explanation, modelAnswer, workingSteps) =>
  ({ ch, topic, section: 'MCQ', type: 'mcq_single', difficulty, marks: 2, stem, options: opts.map((t, i) => [K[i], t]),
    answerKey: { correct: K[correct] }, explanation, modelAnswer, workingSteps });
const num = (ch, topic, difficulty, stem, value, explanation, modelAnswer, workingSteps, o = {}) =>
  ({ ch, topic, section: 'MCQ', type: 'numerical', difficulty, marks: 2, stem,
    answerKey: { value, tolerance: o.tolerance ?? 0, decimals: o.decimals ?? 0, unit: o.unit ?? 'Rs.' }, explanation, modelAnswer, workingSteps });

// ---- computed figures ----
const capital = 250000 - 90000;
const revisedDep = (600000 - 600000 / 10 * 4) / 4;
const disposalGain = 95000 - (200000 - 120000);
const allowanceClose = 0.05 * (500000 - 20000), irrecExpense = 20000 + (allowanceClose - 18000);
const fifoClosing = (100 + 200 - 250) * 60;
const nrv = 9000 - 1500, invValue = Math.min(8000, nrv);
const netSalesTax = 0.18 * 1000000 - 0.18 * 600000;
const bankStmt = 45000 + 8000 - 5000;
const slcClose = 40000 + 300000 - 280000 - 5000 - 7000;
const salesMarkup = 300000 * 1.25, cosMargin = 500000 * (1 - 0.20);
const irProfit = 520000 - 400000 + 60000 - 30000;
const subsIncome = 85000 - 5000 + 7000;
const cfo = 200000 + 50000 - 30000 + 10000 + 15000;
const quick = Number(((300000 - 120000) / 150000).toFixed(2));
const gearing = 400000 / (400000 + 600000) * 100;
const eps = 1200000 / 400000;
const dispCash = 130000, dispAcc = 180000, dispCost = 300000, dispGain = dispCash + dispAcc - dispCost;

module.exports = [
  // ---------- PART A ----------
  mcq(2, 5, 'easy', 'A business has total assets of Rs. 250,000 and total liabilities of Rs. 90,000. What is the owner’s capital?',
    [R(capital), R(340000), R(90000), R(250000)], 0, 'The accounting equation is Assets = Capital + Liabilities, so Capital = Assets − Liabilities.',
    `Capital = 250,000 − 90,000 = ${R(capital)}.`, ['Capital = Assets − Liabilities', `250,000 − 90,000 = ${capital.toLocaleString()}`]),
  mcq(3, 3, 'easy', 'Which body is responsible for developing and issuing IFRS Accounting Standards?',
    ['IFRS Foundation', 'International Accounting Standards Board (IASB)', 'IFRS Interpretations Committee', 'IFRS Advisory Council'], 1,
    'The IASB is the standard-setting body. The IFRS Foundation oversees and funds it, the Interpretations Committee issues interpretations, and the Advisory Council advises.',
    'The IASB develops and issues IFRS Accounting Standards.'),
  mcq(4, 0, 'easy', 'The owner of a shop pays his household electricity bill from personal funds and does not record it in the shop’s books. Which concept is being applied?',
    ['Going concern', 'Business entity', 'Prudence', 'Money measurement'], 1,
    'The business entity concept treats the business as separate from its owner, so the owner’s personal transactions are excluded from the business records.',
    'Business entity concept: only the business’s own transactions are recorded.'),
  // ---------- PART B ----------
  mcq(5, 0, 'easy', 'A customer returns faulty goods. Which document does the seller issue to reduce the amount the customer owes?',
    ['Debit note', 'Goods received note', 'Credit note', 'Purchase order'], 2,
    'A credit note is issued by the seller to reduce the amount owed by the customer, for example after a return or an overcharge.',
    'The seller issues a credit note.'),
  mcq(6, 0, 'easy', 'Goods are bought on credit from Ali Traders for Rs. 40,000. What is the double entry?',
    ['Dr Ali Traders, Cr Purchases', 'Dr Purchases, Cr Cash', 'Dr Purchases, Cr Ali Traders (payables)', 'Dr Inventory, Cr Sales'], 2,
    'A credit purchase increases purchases (an expense, debit) and creates a liability to the supplier (credit). No cash moves yet.',
    'Dr Purchases Rs. 40,000; Cr Ali Traders (trade payables) Rs. 40,000.'),
  num(9, 2, 'difficult', 'A machine costing Rs. 600,000 with nil residual value was depreciated straight-line over 10 years. At the start of year 5 the remaining useful life is revised to 4 years. Calculate the depreciation charge for year 5 (Rs.).',
    revisedDep, 'A change in useful life is a change in estimate: the carrying amount at the date of change is spread over the revised remaining life. Past depreciation is not restated.',
    `Year 5 depreciation = ${R(revisedDep)}.`, ['Annual charge years 1–4 = 600,000 ÷ 10 = 60,000', 'Accumulated depreciation after 4 years = 240,000',
      'Carrying amount = 600,000 − 240,000 = 360,000', `Revised charge = 360,000 ÷ 4 = ${revisedDep.toLocaleString()}`]),
  mcq(9, 4, 'medium', 'An asset costing Rs. 200,000 with accumulated depreciation of Rs. 120,000 is sold for Rs. 95,000. What is the result on disposal?',
    [`Profit of ${R(disposalGain)}`, `Loss of ${R(disposalGain)}`, 'Profit of Rs. 95,000', 'Loss of Rs. 105,000'], 0,
    'Profit or loss on disposal compares sale proceeds with the carrying amount (cost less accumulated depreciation).',
    `Carrying amount 80,000; proceeds 95,000; profit ${R(disposalGain)}.`, ['Carrying amount = 200,000 − 120,000 = 80,000', `Profit = 95,000 − 80,000 = ${disposalGain.toLocaleString()}`]),
  mcq(10, 1, 'medium', 'How should expenditure on research (as opposed to development) be treated under IAS 38?',
    ['Capitalised as an intangible asset', 'Expensed in profit or loss as incurred', 'Capitalised and amortised over five years', 'Deducted from equity'], 1,
    'Research cannot show probable future economic benefits, so it is always expensed. Development costs are capitalised only when strict criteria are met.',
    'Research expenditure is recognised as an expense when incurred.'),
  num(11, 2, 'difficult', 'Receivables are Rs. 500,000 before adjustments. A debt of Rs. 20,000 is to be written off, and the allowance for receivables is to be 5% of remaining receivables. The opening allowance was Rs. 18,000. Calculate the total irrecoverable debts expense for the year (Rs.).',
    irrecExpense, 'The expense combines the debt written off and the change in the allowance. Write the bad debt off first, then base the allowance on the remaining balance.',
    `Expense = 20,000 + ${(allowanceClose - 18000).toLocaleString()} = ${R(irrecExpense)}.`, ['Remaining receivables = 500,000 − 20,000 = 480,000',
      `Closing allowance = 5% × 480,000 = ${allowanceClose.toLocaleString()}`, `Increase in allowance = ${allowanceClose.toLocaleString()} − 18,000 = ${(allowanceClose - 18000).toLocaleString()}`,
      `Total expense = 20,000 + ${(allowanceClose - 18000).toLocaleString()} = ${irrecExpense.toLocaleString()}`]),
  num(16, 3, 'medium', 'Sales ledger control account: opening balance Rs. 40,000; credit sales Rs. 300,000; cash received from customers Rs. 280,000; discounts allowed Rs. 5,000; sales returns Rs. 7,000. Calculate the closing balance (Rs.).',
    slcClose, 'Receivables increase with credit sales and decrease with receipts, discounts allowed and returns.',
    `Closing balance = ${R(slcClose)} (debit).`, [`40,000 + 300,000 − 280,000 − 5,000 − 7,000 = ${slcClose.toLocaleString()}`]),
  num(13, 2, 'medium', 'Opening inventory is 100 units at Rs. 50. A further 200 units are bought at Rs. 60, then 250 units are sold. Using FIFO, calculate the value of closing inventory (Rs.).',
    fifoClosing, 'Under FIFO the earliest units are sold first, so closing inventory consists of the most recent purchases.',
    `Closing inventory = 50 units × Rs. 60 = ${R(fifoClosing)}.`, ['Units available = 100 + 200 = 300; units left = 300 − 250 = 50', 'The 250 sold are the 100 @ 50 and 150 @ 60', `Closing = 50 × 60 = ${fifoClosing.toLocaleString()}`]),
  mcq(13, 1, 'medium', 'An item of inventory cost Rs. 8,000. It can be sold for Rs. 9,000 but needs repairs of Rs. 1,500 before sale. At what amount should it be valued under IAS 2?',
    [R(8000), R(9000), R(invValue), R(6500)], 2, 'IAS 2 values inventory at the lower of cost and net realisable value. NRV is selling price less costs to complete and sell.',
    `NRV = 9,000 − 1,500 = ${nrv.toLocaleString()}; lower of 8,000 and ${nrv.toLocaleString()} = ${R(invValue)}.`),
  num(14, 0, 'medium', 'A registered business makes taxable sales of Rs. 1,000,000 and taxable purchases of Rs. 600,000 (both excluding sales tax). Sales tax is 18%. Calculate the net sales tax payable (Rs.).',
    netSalesTax, 'Output tax charged on sales less input tax paid on purchases gives the net amount payable to the tax authority.',
    `Net payable = 180,000 − 108,000 = ${R(netSalesTax)}.`, ['Output tax = 18% × 1,000,000 = 180,000', 'Input tax = 18% × 600,000 = 108,000', `Net = ${netSalesTax.toLocaleString()}`]),
  num(15, 4, 'medium', 'The corrected cash book shows a debit balance of Rs. 45,000. Unpresented cheques total Rs. 8,000 and outstanding lodgements total Rs. 5,000. What balance should the bank statement show (Rs.)?',
    bankStmt, 'Unpresented cheques have reduced the cash book but not yet the bank balance; outstanding lodgements have increased the cash book but not yet the bank balance.',
    `Bank statement balance = ${R(bankStmt)}.`, ['Start with cash book 45,000', 'Add unpresented cheques 8,000', 'Less outstanding lodgements 5,000', `= ${bankStmt.toLocaleString()}`]),
  // ---------- PART C ----------
  mcq(18, 1, 'easy', 'The owner of a business takes goods for personal use. What is the effect on the financial statements?',
    ['Capital increases', 'Capital decreases through drawings', 'Sales increase', 'Liabilities increase'], 1,
    'Goods taken by the owner are drawings. They reduce the owner’s capital (Dr Drawings, Cr Purchases).',
    'Record as drawings; capital is reduced.'),
  num(19, 2, 'medium', 'Cost of sales is Rs. 300,000 and goods are sold at a mark-up of 25% on cost. Calculate sales (Rs.).',
    salesMarkup, 'Mark-up is profit as a percentage of cost, so sales = cost × (1 + mark-up).', `Sales = 300,000 × 1.25 = ${R(salesMarkup)}.`,
    [`Gross profit = 25% × 300,000 = 75,000`, `Sales = 300,000 + 75,000 = ${salesMarkup.toLocaleString()}`]),
  num(19, 2, 'medium', 'Sales are Rs. 500,000 and the gross profit margin is 20%. Calculate cost of sales (Rs.).',
    cosMargin, 'Margin is gross profit as a percentage of sales, so cost of sales = sales × (1 − margin).', `Cost of sales = ${R(cosMargin)}.`,
    ['Gross profit = 20% × 500,000 = 100,000', `Cost of sales = 500,000 − 100,000 = ${cosMargin.toLocaleString()}`]),
  num(19, 0, 'difficult', 'A trader’s net assets were Rs. 400,000 at the start of the year and Rs. 520,000 at the end. Drawings were Rs. 60,000 and the owner introduced Rs. 30,000 of new capital. Calculate profit for the year (Rs.).',
    irProfit, 'Using the business equation: closing net assets = opening net assets + capital introduced + profit − drawings.', `Profit = ${R(irProfit)}.`,
    [`Increase in net assets = 520,000 − 400,000 = 120,000`, 'Add back drawings 60,000', 'Less capital introduced 30,000', `Profit = ${irProfit.toLocaleString()}`]),
  mcq(20, 0, 'easy', 'In a not-for-profit club’s income and expenditure account, an excess of income over expenditure is called:',
    ['Net profit', 'Surplus', 'Accumulated fund', 'Gross profit'], 1, 'Not-for-profit organisations use “surplus” and “deficit” rather than profit and loss.',
    'An excess of income over expenditure is a surplus, which is added to the accumulated fund.'),
  num(20, 1, 'medium', 'A club received subscriptions of Rs. 85,000 during the year, including Rs. 5,000 for next year. Subscriptions of Rs. 7,000 for this year are still unpaid at the year end. There were no opening arrears or prepayments. Calculate subscription income for the year (Rs.).',
    subsIncome, 'Subscriptions are income on an accruals basis: remove amounts received in advance and add amounts due but unpaid.', `Income = ${R(subsIncome)}.`,
    ['Received 85,000', 'Less received in advance 5,000', 'Add arrears 7,000', `= ${subsIncome.toLocaleString()}`]),
  num(21, 2, 'difficult', 'Profit before tax is Rs. 200,000 after charging depreciation of Rs. 50,000. During the year receivables increased by Rs. 30,000, inventory decreased by Rs. 10,000 and payables increased by Rs. 15,000. Using the indirect method, calculate cash generated from operations (Rs.).',
    cfo, 'Add back non-cash expenses, then adjust for working capital: an increase in receivables uses cash; a decrease in inventory and an increase in payables release cash.',
    `Cash generated from operations = ${R(cfo)}.`, ['200,000 + 50,000 depreciation = 250,000', 'Less increase in receivables 30,000', 'Add decrease in inventory 10,000', 'Add increase in payables 15,000', `= ${cfo.toLocaleString()}`]),
  mcq(21, 0, 'easy', 'In a statement of cash flows, cash paid to buy new machinery is classified as:',
    ['Operating activities', 'Investing activities', 'Financing activities', 'Not shown'], 1,
    'Payments to acquire non-current assets are investing activities. Financing covers capital and borrowings.', 'Purchase of property, plant and equipment is an investing cash outflow.'),
  num(22, 0, 'medium', 'Current assets are Rs. 300,000, including inventory of Rs. 120,000. Current liabilities are Rs. 150,000. Calculate the quick (acid-test) ratio to two decimal places.',
    quick, 'The quick ratio excludes inventory because it is the least liquid current asset.', `Quick ratio = 180,000 ÷ 150,000 = ${quick.toFixed(2)} : 1.`,
    ['Quick assets = 300,000 − 120,000 = 180,000', `180,000 ÷ 150,000 = ${quick.toFixed(2)}`], { decimals: 2, tolerance: 0.005, unit: ': 1' }),
  num(22, 1, 'medium', 'A company has long-term debt of Rs. 400,000 and equity of Rs. 600,000. Calculate gearing as debt ÷ (debt + equity), as a percentage.',
    gearing, 'Gearing measures how much of long-term finance comes from debt. Higher gearing means higher financial risk.', `Gearing = ${gearing}%.`,
    [`400,000 ÷ (400,000 + 600,000) × 100 = ${gearing}%`], { unit: '%' }),
  num(22, 2, 'medium', 'Profit after tax is Rs. 1,200,000 and the company has 400,000 ordinary shares in issue. Calculate earnings per share (Rs.) to two decimal places.',
    eps, 'EPS = profit attributable to ordinary shareholders ÷ number of ordinary shares.', `EPS = Rs. ${eps.toFixed(2)} per share.`,
    [`1,200,000 ÷ 400,000 = ${eps.toFixed(2)}`], { decimals: 2, tolerance: 0.005 }),
  mcq(22, 3, 'easy', 'Which of the following is a limitation of ratio analysis?',
    ['Ratios are always comparable between any two companies', 'Ratios are based on historical information', 'Ratios ignore all monetary amounts', 'Ratios can only be calculated by auditors'], 1,
    'Ratios use past figures and may not predict the future. Differences in accounting policies also limit comparison between entities.', 'Ratios are based on historical data, so they may not reflect current or future performance.'),
  // ---------- DQ ----------
  { ch: 15, topic: 2, section: 'DQ', type: 'descriptive', difficulty: 'exam', marks: 5,
    stem: 'Explain the main reasons why the balance in a business’s cash book may differ from the balance on its bank statement on the same date.',
    answerKey: { rubric: [{ point: 'Unpresented cheques: recorded in the cash book but not yet cleared by the bank (timing difference)', marks: 2 },
      { point: 'Outstanding lodgements: deposits recorded but not yet credited by the bank', marks: 1 },
      { point: 'Items on the bank statement not yet in the cash book, e.g. bank charges, direct debits, standing orders, dishonoured cheques', marks: 1 },
      { point: 'Errors in the cash book or by the bank', marks: 1 }] },
    explanation: 'Differences arise from timing (items recorded by one party before the other) and from items or errors only one party knows about. Cash book items are corrected first; timing differences go in the bank reconciliation statement.',
    modelAnswer: 'Differences arise because (1) cheques issued and recorded in the cash book have not yet been presented to the bank; (2) amounts paid in have not yet been credited by the bank; (3) the bank has recorded items the business has not yet entered, such as bank charges, interest, direct debits, standing orders and dishonoured cheques; and (4) errors may have been made in the cash book or by the bank.' },
  // ---------- NAQ ----------
  { ch: 9, topic: 4, section: 'NAQ', type: 'journal_entry', difficulty: 'exam', marks: 10,
    stem: `Lahore Engineering sells a machine for ${R(dispCash)} cash. The machine cost ${R(dispCost)} and accumulated depreciation to the date of sale is ${R(dispAcc)}. Prepare the journal entry to record the disposal.`,
    options: [['1', 'Cash at bank'], ['2', 'Accumulated depreciation'], ['3', 'Machinery (cost)'], ['4', 'Profit on disposal'], ['5', 'Loss on disposal'], ['6', 'Depreciation expense']],
    answerKey: { lines: [{ account: 'Cash at bank', side: 'Dr', amount: dispCash }, { account: 'Accumulated depreciation', side: 'Dr', amount: dispAcc },
      { account: 'Machinery (cost)', side: 'Cr', amount: dispCost }, { account: 'Profit on disposal', side: 'Cr', amount: dispGain }], marksPerLine: 2.5 },
    workingSteps: [`Carrying amount = ${dispCost.toLocaleString()} − ${dispAcc.toLocaleString()} = ${(dispCost - dispAcc).toLocaleString()}`,
      `Profit = ${dispCash.toLocaleString()} − ${(dispCost - dispAcc).toLocaleString()} = ${dispGain.toLocaleString()}`,
      'Remove the cost and the accumulated depreciation, record the cash, and the balancing figure is the profit'],
    explanation: 'On disposal both the asset’s cost and its accumulated depreciation are removed from the books. The difference between proceeds and carrying amount is a profit or loss in profit or loss.',
    modelAnswer: `Dr Cash at bank ${dispCash.toLocaleString()}; Dr Accumulated depreciation ${dispAcc.toLocaleString()}; Cr Machinery (cost) ${dispCost.toLocaleString()}; Cr Profit on disposal ${dispGain.toLocaleString()}.` },
  { ch: 11, topic: 3, section: 'NAQ', type: 'journal_entry', difficulty: 'exam', marks: 10,
    stem: 'Last year Karachi Traders wrote off a debt of Rs. 15,000 owed by Bilal Stores. This year Bilal Stores unexpectedly pays the full Rs. 15,000 by bank transfer. Prepare the journal entry to record the recovery.',
    options: [['1', 'Cash at bank'], ['2', 'Bad debts recovered (income)'], ['3', 'Trade receivables'], ['4', 'Allowance for receivables']],
    answerKey: { lines: [{ account: 'Cash at bank', side: 'Dr', amount: 15000 }, { account: 'Bad debts recovered (income)', side: 'Cr', amount: 15000 }], marksPerLine: 5 },
    workingSteps: ['The debt was removed from receivables last year, so there is no receivable to credit now', 'Cash increases: Dr Cash at bank 15,000', 'The recovery is income this year: Cr Bad debts recovered 15,000'],
    explanation: 'A recovered debt that was written off in a previous year is recognised as income (or as a reduction of the irrecoverable debts expense) when the cash is received.',
    modelAnswer: 'Dr Cash at bank Rs. 15,000; Cr Bad debts recovered Rs. 15,000 — being recovery of a debt written off in the prior year.' },
];
