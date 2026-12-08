// scripts/ci/skew-clock.cjs: a detector, not a test (step A.11, AR-51). Job `app` preloads it into a second run of the
// unit suite; by hand:
//   NODE_OPTIONS="--require $PWD/scripts/ci/skew-clock.cjs" pnpm test
//
// Every read of Date.now() answers 1.5 s later than the read before. A test that compares two values computed from two
// reads of the clock, without holding it, then fails every time instead of once in a while on a loaded machine.
//
// The guest page renders its countdown from the request time (B-008), so a comparison of two rendered pages is such a
// test unless it holds the clock for its length, as the whole-page comparisons do:
//   t.mock.timers.enable({ apis: ['Date'], now: Date.now() });
// A mocked `Date` replaces this patch until the test ends. `new Date()` is left alone on purpose: the rules take their
// instant as an argument and the renderer reads the clock through Date.now().
'use strict';

const realNow = Date.now.bind(Date);
let reads = 0;
Date.now = () => realNow() + reads++ * 1500;
