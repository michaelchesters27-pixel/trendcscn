# EUR/USD Trend Continuation Scanner

Background-driven Netlify + Supabase scanner for EUR/USD trend continuation setups.

## Locked rules
- Pair: EUR/USD only
- Bias: 1H trend structure
- Execution: M15 scan rhythm / M5 data support where needed
- Entry model: stop orders only
- Target model: fixed 1:2 RR
- New trade ideas:
  - Monday-Friday
  - 07:00-17:00 Europe/London
  - every 15 minutes
- Monitoring only:
  - 17:00-22:00 Europe/London
  - every 2 hours (17:00, 19:00, 21:00)
- Off:
  - 22:00-07:00
  - weekends off

## Dashboard behavior
The website is only a viewer.
Scanning happens in the backend and writes state + ideas to Supabase.

## Netlify environment variables
Set these in Netlify:
- TWELVE_DATA_API_KEY
- SUPABASE_URL
- SUPABASE_SERVICE_ROLE_KEY
- APP_TIMEZONE (optional, defaults to Europe/London)
- PAIR (optional, defaults to EUR/USD)

## Supabase setup
Run:

`supabase/sql/schema.sql`

## Manual scan
- Normal:
  `/.netlify/functions/manual-scan`
- Force test:
  `/.netlify/functions/manual-scan?force=1`

## Functions
- `state` -> dashboard state JSON
- `manual-scan` -> manual trigger
- `scan-active` -> scheduled active scans
- `scan-monitor` -> scheduled monitoring scans

## Notes
This build uses a rule-based placeholder engine structure for Twelve Data inputs and Supabase logging. Deploy this ZIP to GitHub/Netlify, add your environment variables, and run the Supabase schema.


Perfect-fix changes in this build:
- Made scheduling DST-safe by waking functions broadly and letting London-time backend logic decide when to act
- Locked active trade-idea window to 07:00-17:00
- Locked monitor-only window to 17:00-22:00
- Removed the 17:00 active/monitor overlap
- Updated the main button label to 'Run Scan Now'
