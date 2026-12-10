# 塔台 Tower

The operations desk for HDJ's drone business: four product lines (cleaning, heavy-lift,
agriculture, firefighting), selling machines and doing the work as a service.

It follows one deal from the first inquiry to the last payment:

inquiry → quote → approval → sent → accepted → deposit → production order or job → delivered → balance

## Rules it enforces

- A quote cannot be marked sent until the person in charge has approved it. Change a line,
  a price or the deposit and the approval is void.
- No production order and no paid job until the deposit is in. (The person in charge may
  order by exception, with a written reason kept on the deal.)
- A flight is cleared only when all seven pre-flight checks are ticked, and only by the
  person in charge. Change the date, site or pilot and the clearance is void.
- Delivery can be confirmed only after the production order has arrived or the job is done.
- Nothing is ever sent from the page. AI drafts are drafts.

## Agents on duty

Ten run on rules (brief, missing-info check, workload calculator, approval gate, follow-up
reminder, deposit gate, collections, production tracker, pre-flight gate, readiness check).
Two use AI, only on a tap: the inquiry reader and the drafter.

## Files

`part1.html` shell and styles · `part2.js` store, rules, derived state · `part3.js` views ·
`part4.js` sheets, AI, actions, start-up · `build.sh` assembles `app.html` (the published file).

`node test/walkthrough.cjs` walks a service deal and a machine sale end to end against an
in-memory stand-in for the artifact runtime. It should end with `ERRORS: none`.

## Data

Collections: `deals`, `prod`, `jobs` (anyone who can use the page may write);
`catalog`, `ready`, `decisions`, `settings` (editors only). Records flagged `demo: true`
are sample data and can be cleared from the page in one step.
