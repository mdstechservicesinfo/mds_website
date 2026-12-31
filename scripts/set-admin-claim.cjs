/*
 * Run only in a trusted environment with Firebase Admin SDK credentials.
 * Never add a service-account JSON key to the website, repository, or public hosting.
 *
 * Usage:
 *   npm install --no-save firebase-admin
 *   GOOGLE_APPLICATION_CREDENTIALS="/secure/path/service-account.json" \
 *     node scripts/set-admin-claim.cjs admin@example.com
 */
const { initializeApp, applicationDefault } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

async function main() {
  const email = process.argv[2];
  if (!email) {
    throw new Error("Usage: node scripts/set-admin-claim.cjs <administrator-email>");
  }
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    throw new Error("Set GOOGLE_APPLICATION_CREDENTIALS to a protected service-account JSON file.");
  }

  initializeApp({ credential: applicationDefault() });
  const auth = getAuth();
  const user = await auth.getUserByEmail(email);
  await auth.setCustomUserClaims(user.uid, {
    ...(user.customClaims || {}),
    admin: true,
  });
  console.log(`Administrator claim granted to ${user.email} (${user.uid}).`);
  console.log("The user must sign out and sign in again to refresh the ID token.");
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
