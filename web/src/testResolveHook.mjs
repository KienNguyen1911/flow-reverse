/**
 * Node ESM loader hook for the TypeScript test build.
 *
 * `tsc` emits the imports written in the source, and this project writes them the way a bundler
 * wants them (`./constants`, no extension). Node's ESM resolver requires the extension, so every
 * runtime import in a compiled module would fail. Rather than rewrite imports in `src/` — and
 * make the app's source carry Node's constraint — this hook appends `.js` when resolution fails
 * without it.
 *
 * Only the test build under `.test-dist/` is affected; the app itself is bundled by Vite.
 */
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (err) {
    const relative = specifier.startsWith("./") || specifier.startsWith("../");
    if (!relative || /\.[cm]?js$/.test(specifier)) throw err;
    return next(`${specifier}.js`, context);
  }
}
