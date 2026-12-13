const test = require('node:test');
const assert = require('node:assert');
const { toFunction } = require('../js/parser.js');
const { bisection, newton, secant, derivative } = require('../js/methods.js');

// x^3 - x - 2 has one real root, at about 1.5213797
const cubic = toFunction('x^3 - x - 2');
const KNOWN_ROOT = 1.5213797068;

test('bisection finds the root of x^3 - x - 2 on [1, 2]', () => {
  const result = bisection(cubic, 1, 2, { tolerance: 1e-8, maxIterations: 50 });

  assert.strictEqual(result.converged, true);
  assert.ok(Math.abs(result.root - KNOWN_ROOT) < 1e-6);
  assert.ok(result.iterations.length > 20, 'bisection should need a lot of steps');

  const first = result.iterations[0];
  const last = result.iterations[result.iterations.length - 1];
  assert.ok(last.error < first.error, 'the error should go down');
});

test('newton needs very few steps for the same root', () => {
  const result = newton(cubic, 1.5, { tolerance: 1e-8, maxIterations: 50 });

  assert.strictEqual(result.converged, true);
  assert.ok(Math.abs(result.root - KNOWN_ROOT) < 1e-6);
  assert.ok(result.iterations.length < 6, 'newton should be fast here');
});

test('secant gets the same root without a derivative', () => {
  const result = secant(cubic, 1, 2, { tolerance: 1e-8, maxIterations: 50 });

  assert.strictEqual(result.converged, true);
  assert.ok(Math.abs(result.root - KNOWN_ROOT) < 1e-6);
});

test('the three methods agree on the same root', () => {
  const b = bisection(cubic, 1, 2, { tolerance: 1e-10, maxIterations: 100 });
  const n = newton(cubic, 1.5, { tolerance: 1e-10, maxIterations: 100 });
  const s = secant(cubic, 1, 2, { tolerance: 1e-10, maxIterations: 100 });

  assert.ok(Math.abs(b.root - n.root) < 1e-8);
  assert.ok(Math.abs(b.root - s.root) < 1e-8);
});

test('it also works on cos(x) - x', () => {
  const f = toFunction('cos(x) - x');
  const result = newton(f, 0.5, { tolerance: 1e-10, maxIterations: 50 });

  assert.strictEqual(result.converged, true);
  assert.ok(Math.abs(result.root - 0.7390851332) < 1e-8);
});

test('bisection refuses an interval without a sign change', () => {
  const result = bisection(toFunction('x^2 + 1'), -1, 1);

  assert.strictEqual(result.converged, false);
  assert.strictEqual(result.root, null);
  assert.match(result.reason, /same sign/);
  assert.strictEqual(result.iterations.length, 0);
});

test('bisection stops at an endpoint that is already a root', () => {
  const result = bisection(toFunction('x^2 - 4'), 2, 5);

  assert.strictEqual(result.converged, true);
  assert.strictEqual(result.root, 2);
});

test('newton stops when the derivative is zero', () => {
  const result = newton(toFunction('x^2 + 1'), 0);

  assert.strictEqual(result.converged, false);
  assert.match(result.reason, /derivative is zero/);
});

test('secant stops when the two guesses have the same value', () => {
  const result = secant(toFunction('x^2'), -1, 1);

  assert.strictEqual(result.converged, false);
  assert.match(result.reason, /secant line is flat/);
});

test('newton reports a method that cycles instead of a fake root', () => {
  // from 0 this one jumps to 1 and back to 0 forever
  const result = newton(toFunction('x^3 - 2*x + 2'), 0, { tolerance: 1e-10, maxIterations: 30 });

  assert.strictEqual(result.converged, false);
  assert.strictEqual(result.root, null);
  assert.strictEqual(result.iterations.length, 30);
  assert.match(result.reason, /without reaching the tolerance/);
});

test('the derivative helper is close to 2x', () => {
  const f = toFunction('x^2');
  assert.ok(Math.abs(derivative(f, 3) - 6) < 1e-5);
  assert.ok(Math.abs(derivative(f, -4) + 8) < 1e-5);
});

test('a bad tolerance is rejected', () => {
  assert.throws(() => bisection(cubic, 1, 2, { tolerance: 0 }), /positive number/);
  assert.throws(() => newton(cubic, 1.5, { maxIterations: 0 }), /at least 1/);
});

test('bisection wants a smaller than b', () => {
  const result = bisection(cubic, 2, 1);
  assert.strictEqual(result.converged, false);
  assert.match(result.reason, /smaller than b/);
});
