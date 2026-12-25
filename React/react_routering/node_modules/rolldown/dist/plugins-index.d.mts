import { t as esmExternalRequirePlugin } from "./shared/constructors-CnOYGn29.mjs";
import { Yt as StringOrRegExp, z as BuiltinPlugin } from "./shared/define-config-pkr1Ss4Z.mjs";
import { x as BindingReplacePluginConfig } from "./shared/parse-aD7BnC1u.mjs";
/**
 * @since 1.3.4
 */
interface InjectPluginOptions {
  /**
   * Only inject into modules whose id matches these patterns.
   */
  include?: StringOrRegExp | StringOrRegExp[];
  /**
   * Never inject into modules whose id matches these patterns, even if they match {@linkcode include}.
   */
  exclude?: StringOrRegExp | StringOrRegExp[];
}
/**
 * Injects imports for global variables a module uses, like `@rollup/plugin-inject`.
 *
 * `values` takes the same shape as the `transform.inject` option.
 *
 * @example
 * **Skip dependencies**
 * ```js
 * injectPlugin(
 *   { useState: ['#app', 'useState'] },
 *   { exclude: /node_modules/ },
 * )
 * ```
 *
 * @see https://rolldown.rs/builtin-plugins/inject
 * @category Builtin Plugins
 * @since 1.3.4
 */
export declare function injectPlugin(values: Record<string, string | [string, string]>, options?: InjectPluginOptions): BuiltinPlugin;
/**
 * Replaces targeted strings in files while bundling.
 *
 * @example
 * **Basic usage**
 * ```js
 * replacePlugin({
 *   'process.env.NODE_ENV': JSON.stringify('production'),
 *    __buildVersion: 15
 * })
 * ```
 * @example
 * **With options**
 * ```js
 * replacePlugin({
 *   'process.env.NODE_ENV': JSON.stringify('production'),
 *   __buildVersion: 15
 * }, {
 *   preventAssignment: false,
 * })
 * ```
 *
 * @see https://rolldown.rs/builtin-plugins/replace
 * @category Builtin Plugins
 * @since 1.0.0-beta.48
 */
export declare function replacePlugin(values?: BindingReplacePluginConfig["values"], options?: Omit<BindingReplacePluginConfig, "values">): BuiltinPlugin;
export { type InjectPluginOptions, esmExternalRequirePlugin };