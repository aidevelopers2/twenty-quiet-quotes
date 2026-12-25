import { runTwenty } from './run-twenty';

function validateEnvironmentOrThrow(): { apiUrl: string } {
  const apiUrl = process.env.TWENTY_API_URL;

  if (!apiUrl || !process.env.TWENTY_API_KEY) {
    throw new Error(
      'TWENTY_API_URL and TWENTY_API_KEY must be set. See "Tests" in README.md.',
    );
  }

  return { apiUrl };
}

async function checkServerOrThrow(apiUrl: string) {
  const response = await fetch(`${apiUrl}/healthz`).catch(() => {
    throw new Error(
      `Twenty server is not reachable at ${apiUrl}. ` +
        'Make sure the server is running before executing integration tests.',
    );
  });

  if (!response.ok) {
    throw new Error(`Server at ${apiUrl} returned ${response.status}`);
  }
}

async function uninstallAppOrThrow() {
  const result = await runTwenty(['app', 'uninstall', '--yes']);

  if (!result.ok && result.error.code !== 'APP_NOT_INSTALLED') {
    throw new Error(
      `App uninstall failed: ${result.error.code} ${result.error.message}`,
    );
  }
}

// The app stays installed afterwards, so that CI can take a picture of it. The
// next run starts by removing it.
export async function setup() {
  const { apiUrl } = validateEnvironmentOrThrow();

  await checkServerOrThrow(apiUrl);
  await uninstallAppOrThrow();

  const result = await runTwenty(['app', 'apply', '--create']);

  if (!result.ok) {
    throw new Error(
      `App apply failed: ${result.error.code} ${result.error.message}`,
    );
  }
}
