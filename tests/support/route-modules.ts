/*
 * Lets node:test import the real admin route handlers without a Next.js
 * server: resolves the "@/" alias and extensionless imports the way the
 * bundler does, and serves the request cookies from a variable. Call it
 * before the first dynamic import() of a route.
 */
import * as nodeModule from "node:module";

type Resolved = { url: string; shortCircuit?: boolean };
type NextResolve = (specifier: string, context: unknown) => Resolved;

// In Node since 22.15, but not in the installed @types/node.
const { registerHooks } = nodeModule as unknown as {
  registerHooks(hooks: {
    resolve(
      specifier: string,
      context: { parentURL?: string },
      nextResolve: NextResolve,
    ): Resolved;
  }): void;
};

const SRC = new URL("../../src/", import.meta.url).href;
const FAKE_HEADERS = `data:text/javascript,${encodeURIComponent(`
  export const headers = async () => new Headers();
  export const cookies = async () => ({
    get: (name) => {
      const value = globalThis.gsnmTestCookies?.[name];
      return value === undefined ? undefined : { name, value };
    },
  });
`)}`;
/** Only pages redirect; a route handler that does so should fail the test. */
const FAKE_NAVIGATION = `data:text/javascript,${encodeURIComponent(`
  export const redirect = (to) => { throw new Error("Redirect to " + to); };
`)}`;

const state = globalThis as typeof globalThis & {
  gsnmTestCookies?: Record<string, string>;
};

export function setTestCookies(cookies: Record<string, string>) {
  state.gsnmTestCookies = cookies;
}

export function registerRouteModules() {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier === "next/headers")
        return { url: FAKE_HEADERS, shortCircuit: true };
      if (specifier === "next/navigation")
        return { url: FAKE_NAVIGATION, shortCircuit: true };
      if (/^next\/[a-z]+$/.test(specifier))
        return nextResolve(`${specifier}.js`, context);
      const target = specifier.startsWith("@/")
        ? SRC + specifier.slice(2)
        : specifier;
      const local =
        context.parentURL?.startsWith(SRC) && /^(file:|\.)/.test(target);
      return nextResolve(
        local && !/\.[a-z]+$/.test(target) ? `${target}.ts` : target,
        context,
      );
    },
  });
}
