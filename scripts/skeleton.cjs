// straight-skeleton е компилиран за браузър; тук му даваме минимална среда в Node.
globalThis.window = globalThis; globalThis.self ??= globalThis; globalThis.location ??= { href: 'file:///' };
module.exports = require('straight-skeleton');
