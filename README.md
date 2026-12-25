# Quiet Quotes

This [Twenty](https://twenty.com) app finds quotes that nobody has chased and puts a follow-up task on the deal owner's list.

![A quote is sent on day 0. After 7, 14 and 21 days without contact the app adds a follow-up task. Then it stops.](docs/how-it-works.svg)

Many firms send a quote and never ask about it again. Fill in the day a quote went out, and the app watches it from there. After 7 days without contact it creates the task "Follow up on the quote: New ovens for Harbour Bakery", due that day and linked to the deal. It does this three times at most, a week apart, and leaves won and lost deals alone.

## What it adds to Twenty

![The Quiet quotes view in Twenty with three made-up deals: the day each quote went out, how often it was followed up and when.](docs/quiet-quotes-view.png)

- **Three fields on opportunities**: Quote sent on, Quote follow-ups, Last follow-up on.
- **A daily job** that creates the tasks and keeps the last two fields up to date.
- **A "Quiet quotes" view** in the sidebar, with the oldest quotes first.
- **A dashboard widget** that shows what is still waiting for a yes or no, for example "14 undecided quotes worth $38,200". Add it from the widget list when you edit a dashboard.
- **An address for your own tools**, open to logged-in users only: `GET /s/quiet-quotes/undecided`. It gives the numbers behind the widget, for the deals that user may see. If your server gives apps an address of their own, use that instead of `/s`.

  ```json
  {
    "count": 14,
    "totals": [{ "currencyCode": "USD", "amountMicros": 38200000000 }]
  }
  ```

## Install

You need Twenty 2.75 or later, Node.js 24 or 26, and admin access to the workspace.

```bash
npm install -g twenty@2.75.0
corepack enable

git clone https://github.com/aidevelopers2/twenty-quiet-quotes.git
cd twenty-quiet-quotes
yarn install

twenty auth login --url https://your-workspace.twenty.com --use
twenty app apply --create
```

Then fill in **Quote sent on** for the deals that have a quote out. The app ignores every deal without that date, so nothing happens until you do.

To run the job now instead of waiting for the morning:

```bash
twenty app exec --name follow-up-quiet-quotes
```

## Settings

In Twenty, open **Settings > Applications > Quiet Quotes**.

| Setting | Default | What it does |
| - | - | - |
| Days before a quote counts as quiet | 7 | Full days since the quote was sent or last followed up, whichever is later. At least 1. |
| Most follow-ups per quote | 3 | After this many, the app leaves the quote alone. 0 switches the daily job off, and the fields, the view and the widget stay. |
| Stages that mean the deal is over | Customer, Won, Lost, Closed won, Closed lost | Deals in these stages are never followed up. Change them if your pipeline uses other names. |

## Good to know

- **You chased the customer yourself?** Change **Last follow-up on**, and the 7 days start again.
- **You sent a new quote on the same deal?** Change **Quote sent on** and set **Quote follow-ups** back to 0.
- **Want the email written too?** The [quiet quotes agent](https://github.com/aidevelopers2/quiet-quotes-agent) reads the same three fields, drafts the follow-up and waits for your yes. Set **Most follow-ups per quote** to 0 first. Otherwise this app and the agent both count follow-ups on the same deals.
- **The job runs once a day**, between 07:00 and 08:00 UTC, so the first task can come up to a day after the 7 days are over.
- **The widget counts every quote sent at least 7 days ago that is neither won nor lost**, chased or not. It uses the same settings as the daily job.
- **Running it twice is safe.** A second run on the same day finds nothing to do. If a run breaks off half way, the next one finishes the work without creating a task twice.

## What it does not do

- It does not write to customers. It only creates tasks for your team.
- It does not know when you send a quote or call a customer. It goes by the dates on the deal.
- It does not tick off tasks. An old follow-up stays on the list until someone closes it.
- The view cannot follow the settings or filter on "more than 7 days ago". It lists every open quote with fewer than 3 follow-ups, so quotes from the last few days are in it too, at the bottom. The only closed stage it knows is Twenty's own, Customer. If your pipeline has others, such as Lost, add them to the filter of the view.
- It does not convert currencies. Each currency has its own total.

## Tests

```bash
yarn lint
yarn typecheck
yarn test:unit
```

The unit tests need no server. They cover the dates to the second, the settings, 450 deals over several pages, a second run on the same day, one bad deal among many, and runs that break off between two writes.

`yarn test` installs the app on a live server, adds five made-up deals, runs the job twice and checks the tasks. It leaves the app and the deals behind, so use a [test instance](https://docs.twenty.com/developers/extend/apps/getting-started/local-server#integration-tests). Set `TWENTY_API_URL`, and set `TWENTY_API_KEY` to the access token of a user, because API keys cannot run a job by hand.

[![CI](https://github.com/aidevelopers2/twenty-quiet-quotes/actions/workflows/ci.yml/badge.svg)](https://github.com/aidevelopers2/twenty-quiet-quotes/actions/workflows/ci.yml)

GitHub Actions runs all of these on a fresh Twenty server for every push to `main`, and keeps a screenshot of the view with each run.

Not tested on a live server: the daily schedule itself (the test starts the job by hand), the dashboard widget, and workspaces with hundreds of quotes.

## Licence

[MIT](LICENSE)
