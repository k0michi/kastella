/** Set at build time by electron.vite.config.ts */
declare const __CHANNEL__: 'dev' | 'stable';

declare module "electron-squirrel-startup" {
  // Whether the app was started by the Windows installer
  const isSquirrelEvent: boolean;
  export default isSquirrelEvent;
}
