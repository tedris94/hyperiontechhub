/**
 * cPanel / CloudLinux (lsnode + Passenger) hands the app a socket as fd 0 that is already
 * registered with the event loop. The first read of `process.stdin` then throws
 * `Error: open EEXIST` (libuv epoll EEXIST). Node's ESM facade for the `process` builtin
 * enumerates every export, including `stdin`, so any ESM `import 'node:process'` (Payload,
 * pino, etc.) crashes at request time and every Payload call fails with "open EEXIST".
 *
 * Probe once at startup; if it throws, replace `process.stdin` with an inert stream.
 * Imported first from server.js. Harmless on hosts where the getter works.
 */
import { Readable } from 'node:stream'

try {
  void process.stdin
} catch {
  Object.defineProperty(process, 'stdin', {
    configurable: true,
    enumerable: true,
    get() {
      return new Readable({
        read() {
          this.push(null)
        },
      })
    },
  })
}
