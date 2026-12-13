// The three root finding methods. Each one takes a function f and returns
// every iteration it made, so the page can show the table and the error plot.
(function (global) {
  'use strict';

  var DEFAULT_TOLERANCE = 1e-8;
  var DEFAULT_MAX_ITERATIONS = 50;
  var LIMIT = 1e12;

  function readOptions(options) {
    options = options || {};
    var tolerance = options.tolerance === undefined ? DEFAULT_TOLERANCE : options.tolerance;
    var maxIterations = options.maxIterations === undefined ? DEFAULT_MAX_ITERATIONS : options.maxIterations;

    if (!(tolerance > 0)) {
      throw new Error('The tolerance has to be a positive number');
    }
    if (!(maxIterations >= 1)) {
      throw new Error('The maximum number of iterations has to be at least 1');
    }

    return { tolerance: tolerance, maxIterations: Math.floor(maxIterations) };
  }

  function failure(reason, iterations) {
    return {
      converged: false,
      root: null,
      iterations: iterations || [],
      reason: reason
    };
  }

  function success(root, iterations, reason) {
    return {
      converged: true,
      root: root,
      iterations: iterations,
      reason: reason || 'converged'
    };
  }

  function derivative(f, x) {
    var h = 1e-6 * Math.max(1, Math.abs(x));
    return (f(x + h) - f(x - h)) / (2 * h);
  }

  // Bisection: keep an interval where f changes sign and cut it in half.
  function bisection(f, a, b, options) {
    var settings = readOptions(options);
    var iterations = [];

    if (!(a < b)) {
      return failure('a has to be smaller than b');
    }

    var fa = f(a);
    var fb = f(b);

    if (!isFinite(fa) || !isFinite(fb)) {
      return failure('f is not defined at a or at b');
    }

    if (fa === 0) {
      iterations.push({ n: 1, x: a, fx: 0, error: 0 });
      return success(a, iterations, 'f(a) is already zero');
    }

    if (fb === 0) {
      iterations.push({ n: 1, x: b, fx: 0, error: 0 });
      return success(b, iterations, 'f(b) is already zero');
    }

    if (fa * fb > 0) {
      return failure('f(a) and f(b) have the same sign, so there is no sign change to work with');
    }

    var mid = a;

    for (var n = 1; n <= settings.maxIterations; n++) {
      mid = (a + b) / 2;
      var fm = f(mid);
      var error = Math.abs(b - a) / 2;

      iterations.push({ n: n, x: mid, fx: fm, error: error });

      if (fm === 0 || error < settings.tolerance) {
        return success(mid, iterations);
      }

      if (fa * fm < 0) {
        b = mid;
        fb = fm;
      } else {
        a = mid;
        fa = fm;
      }
    }

    return failure('Stopped after ' + settings.maxIterations +
      ' iterations without reaching the tolerance', iterations);
  }

  // Newton-Raphson: follow the tangent line from the current guess.
  function newton(f, x0, options) {
    var settings = readOptions(options);
    var iterations = [];
    var x = x0;

    for (var n = 1; n <= settings.maxIterations; n++) {
      var fx = f(x);
      var slope = derivative(f, x);

      if (!isFinite(fx) || !isFinite(slope)) {
        return failure('f or its derivative is not a number at x = ' + x, iterations);
      }

      if (Math.abs(slope) < 1e-12) {
        return failure('The derivative is zero at x = ' + x + ', so the tangent line never meets the axis',
          iterations);
      }

      var next = x - fx / slope;
      var error = Math.abs(next - x);
      var fNext = f(next);

      iterations.push({ n: n, x: next, fx: fNext, error: error });

      if (!isFinite(next) || Math.abs(next) > LIMIT) {
        return failure('The guesses ran away from the root (divergence)', iterations);
      }

      if (Math.abs(fNext) < settings.tolerance || error < settings.tolerance) {
        return success(next, iterations);
      }

      x = next;
    }

    return failure('Stopped after ' + settings.maxIterations +
      ' iterations without reaching the tolerance', iterations);
  }

  // Secant: like Newton, but the slope comes from the last two guesses
  // instead of the derivative, so nothing has to be differentiated.
  function secant(f, x0, x1, options) {
    var settings = readOptions(options);
    var iterations = [];
    var previous = x0;
    var current = x1;

    if (previous === current) {
      return failure('x0 and x1 have to be two different numbers');
    }

    for (var n = 1; n <= settings.maxIterations; n++) {
      var fPrevious = f(previous);
      var fCurrent = f(current);

      if (!isFinite(fPrevious) || !isFinite(fCurrent)) {
        return failure('f is not a number at one of the last two guesses', iterations);
      }

      var denominator = fCurrent - fPrevious;

      if (denominator === 0) {
        return failure('f(x0) equals f(x1), so the secant line is flat and cannot be used', iterations);
      }

      var next = current - fCurrent * (current - previous) / denominator;
      var error = Math.abs(next - current);
      var fNext = f(next);

      iterations.push({ n: n, x: next, fx: fNext, error: error });

      if (!isFinite(next) || Math.abs(next) > LIMIT) {
        return failure('The guesses ran away from the root (divergence)', iterations);
      }

      if (Math.abs(fNext) < settings.tolerance || error < settings.tolerance) {
        return success(next, iterations);
      }

      previous = current;
      current = next;
    }

    return failure('Stopped after ' + settings.maxIterations +
      ' iterations without reaching the tolerance', iterations);
  }

  var api = {
    bisection: bisection,
    newton: newton,
    secant: secant,
    derivative: derivative,
    DEFAULT_TOLERANCE: DEFAULT_TOLERANCE,
    DEFAULT_MAX_ITERATIONS: DEFAULT_MAX_ITERATIONS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.RootFinders = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
