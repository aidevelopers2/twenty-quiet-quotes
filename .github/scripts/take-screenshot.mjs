// Logs in to the test instance as the demo user, opens the "Quiet quotes" view
// from the sidebar and takes a picture of it. Uses the Chrome of the runner.
import { chromium } from 'playwright-core';

const { TWENTY_API_URL, DEMO_EMAIL, DEMO_PASSWORD } = process.env;

const LOG_IN = `
  mutation LogIn($email: String!, $password: String!, $origin: String!) {
    getLoginTokenFromCredentials(
      email: $email
      password: $password
      origin: $origin
    ) {
      loginToken {
        token
      }
    }
  }
`;

const response = await fetch(`${TWENTY_API_URL}/metadata`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: LOG_IN,
    variables: {
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      origin: TWENTY_API_URL,
    },
  }),
});
const { data, errors } = await response.json();

if (errors) {
  throw new Error(`Could not log in: ${JSON.stringify(errors)}`);
}

const { token } = data.getLoginTokenFromCredentials.loginToken;

const browser = await chromium.launch({ channel: 'chrome' });

try {
  const page = await browser.newPage({
    viewport: { width: 1600, height: 640 },
    deviceScaleFactor: 2,
  });

  await page.goto(`${TWENTY_API_URL}/verify?loginToken=${token}`);
  await page.getByText('Quiet quotes', { exact: true }).first().click();
  await page.getByText('New ovens for Harbour Bakery').first().waitFor();
  await page.screenshot({ path: 'quiet-quotes-view.png' });
} finally {
  await browser.close();
}
