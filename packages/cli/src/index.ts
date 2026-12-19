/**
 * @productcraft/cli: the `productcraft` command line. `bin/productcraft.js` calls `main()`;
 * `run(argv, io)` is the same program without process side effects, for tests and wrappers.
 */
export { run, main } from "./commands.js";
export { CLI_VERSION } from "./context.js";
export type { CliIO } from "./context.js";
