/*
 * Loaded into the test server with `--import`. Answers Google's token address
 * on this machine, so the sign-in runs in full without the internet. The test
 * writes the claims of the account into the `code`.
 */
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const realFetch = globalThis.fetch;

globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url !== TOKEN_URL) return realFetch(input, init);
  const form = new URLSearchParams(String(init?.body));
  const complete =
    form.get("client_id") === "test-client" &&
    form.get("client_secret") === "test-secret" &&
    form.get("code_verifier")?.length >= 43 &&
    form.get("redirect_uri")?.endsWith("/api/auth/google/callback");
  if (!complete || form.get("code") === "refused")
    return Response.json({ error: "invalid_grant" }, { status: 400 });
  return Response.json({ id_token: `x.${form.get("code")}.y` });
};
