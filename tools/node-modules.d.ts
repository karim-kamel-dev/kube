// The build tools are Node scripts. These are the only Node modules they require, and the only reason
// they are declared here is that tsconfig sets "types": [] so the Node globals stay out of the browser
// code: importing @types/node would make every setTimeout in models-data resolve to Node's Timeout.
declare module "fs" { const v: any; export = v; }
declare module "path" { const v: any; export = v; }
declare module "crypto" { const v: any; export = v; }
declare module "child_process" { export const execFileSync: any; export const spawnSync: any; }
