// The PDF components load React through webpack's `__non_webpack_require__` escape hatch.
// Outside webpack (Jest) the native `require` is the equivalent.
global.__non_webpack_require__ = require;
