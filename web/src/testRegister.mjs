/** Registers `testResolveHook.mjs` so `node --test` can resolve the compiled sources. */
import { register } from "node:module";
register("./testResolveHook.mjs", import.meta.url);
