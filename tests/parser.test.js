const test = require('node:test');
const assert = require('node:assert');
const { toFunction } = require('../js/parser.js');

test('multiplies before it adds', () => {
  assert.strictEqual(toFunction('2 + 3 * 4')(0), 14);
  assert.strictEqual(toFunction('(2 + 3) * 4')(0), 20);
  assert.strictEqual(toFunction('10 - 4 - 3')(0), 3);
});

test('x is the variable', () => {
  assert.strictEqual(toFunction('x^2 - 2')(3), 7);
  assert.strictEqual(toFunction('2 * x + 1')(5), 11);
});

test('powers are right associative and unary minus comes after them', () => {
  assert.strictEqual(toFunction('2^3^2')(0), 512);
  assert.strictEqual(toFunction('-x^2')(3), -9);
  assert.strictEqual(toFunction('(-x)^2')(3), 9);
});

test('functions and constants', () => {
  assert.ok(Math.abs(toFunction('sin(pi/2)')(0) - 1) < 1e-12);
  assert.ok(Math.abs(toFunction('cos(0)')(0) - 1) < 1e-12);
  assert.ok(Math.abs(toFunction('ln(e)')(0) - 1) < 1e-12);
  assert.ok(Math.abs(toFunction('log(1000)')(0) - 3) < 1e-12);
  assert.strictEqual(toFunction('sqrt(x)')(16), 4);
  assert.strictEqual(toFunction('abs(x - 10)')(4), 6);
});

test('scientific notation works inside a formula', () => {
  assert.strictEqual(toFunction('2e-3 * 1000')(0), 2);
  assert.strictEqual(toFunction('1.5e2')(0), 150);
});

test('a broken formula gives a message, not a crash', () => {
  assert.throws(() => toFunction('x +'), /ends too early/);
  assert.throws(() => toFunction('x $ 2'), /do not understand the character/);
  assert.throws(() => toFunction('foo(x)'), /do not know "foo"/);
  assert.throws(() => toFunction('2 * (x + 1'), /"\)" is missing/);
  assert.throws(() => toFunction('x + 1)'), /something extra/);
  assert.throws(() => toFunction('   '), /Type a formula/);
});
