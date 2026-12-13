// Turns text like "x^3 - x - 2" into a small tree, then evaluates it for a given x.
// I wrote this instead of using eval() so a typo in the formula cannot run code.
(function (global) {
  'use strict';

  var FUNCTIONS = {
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    sqrt: Math.sqrt,
    exp: Math.exp,
    abs: Math.abs,
    ln: Math.log,
    log: Math.log10
  };

  var CONSTANTS = {
    pi: Math.PI,
    e: Math.E
  };

  function tokenize(text) {
    var tokens = [];
    var i = 0;

    while (i < text.length) {
      var ch = text.charAt(i);

      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }

      if (/[0-9.]/.test(ch)) {
        var start = i;
        while (i < text.length && /[0-9.]/.test(text.charAt(i))) i++;
        // allow 1e-3 style exponents, but only when the e is part of the number
        if ((text.charAt(i) === 'e' || text.charAt(i) === 'E')) {
          var afterE = text.charAt(i + 1);
          var afterSign = text.charAt(i + 2);
          if (/[0-9]/.test(afterE) || (/[+\-]/.test(afterE) && /[0-9]/.test(afterSign))) {
            i++;
            if (/[+\-]/.test(text.charAt(i))) i++;
            while (i < text.length && /[0-9]/.test(text.charAt(i))) i++;
          }
        }
        var value = Number(text.slice(start, i));
        if (!isFinite(value)) {
          throw new Error('"' + text.slice(start, i) + '" is not a number');
        }
        tokens.push({ type: 'number', value: value });
        continue;
      }

      if (/[a-zA-Z_]/.test(ch)) {
        var nameStart = i;
        while (i < text.length && /[a-zA-Z0-9_]/.test(text.charAt(i))) i++;
        tokens.push({ type: 'name', value: text.slice(nameStart, i).toLowerCase() });
        continue;
      }

      if ('+-*/^(),'.indexOf(ch) >= 0) {
        tokens.push({ type: ch });
        i++;
        continue;
      }

      throw new Error('I do not understand the character "' + ch + '"');
    }

    return tokens;
  }

  function Parser(tokens) {
    this.tokens = tokens;
    this.position = 0;
  }

  Parser.prototype.peek = function () {
    return this.tokens[this.position];
  };

  Parser.prototype.next = function () {
    var token = this.tokens[this.position];
    this.position++;
    return token;
  };

  Parser.prototype.expect = function (type) {
    var token = this.next();
    if (!token || token.type !== type) {
      throw new Error('A "' + type + '" is missing');
    }
    return token;
  };

  // expression = term (("+" | "-") term)*
  Parser.prototype.parseExpression = function () {
    var node = this.parseTerm();
    while (this.peek() && (this.peek().type === '+' || this.peek().type === '-')) {
      var op = this.next().type;
      node = { type: 'binary', op: op, left: node, right: this.parseTerm() };
    }
    return node;
  };

  // term = unary (("*" | "/") unary)*
  Parser.prototype.parseTerm = function () {
    var node = this.parseUnary();
    while (this.peek() && (this.peek().type === '*' || this.peek().type === '/')) {
      var op = this.next().type;
      node = { type: 'binary', op: op, left: node, right: this.parseUnary() };
    }
    return node;
  };

  Parser.prototype.parseUnary = function () {
    var token = this.peek();
    if (token && (token.type === '-' || token.type === '+')) {
      this.next();
      var operand = this.parseUnary();
      return token.type === '-' ? { type: 'negate', operand: operand } : operand;
    }
    return this.parsePower();
  };

  // power is right associative, so 2^3^2 is 2^(3^2)
  Parser.prototype.parsePower = function () {
    var base = this.parsePrimary();
    if (this.peek() && this.peek().type === '^') {
      this.next();
      return { type: 'binary', op: '^', left: base, right: this.parseUnary() };
    }
    return base;
  };

  Parser.prototype.parsePrimary = function () {
    var token = this.next();

    if (!token) {
      throw new Error('The formula ends too early');
    }

    if (token.type === 'number') {
      return { type: 'number', value: token.value };
    }

    if (token.type === '(') {
      var inner = this.parseExpression();
      this.expect(')');
      return inner;
    }

    if (token.type === 'name') {
      var name = token.value;

      if (name === 'x') {
        return { type: 'x' };
      }

      if (Object.prototype.hasOwnProperty.call(CONSTANTS, name)) {
        return { type: 'number', value: CONSTANTS[name] };
      }

      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, name)) {
        this.expect('(');
        var argument = this.parseExpression();
        this.expect(')');
        return { type: 'call', name: name, argument: argument };
      }

      throw new Error('I do not know "' + name + '". Use x, pi, e, or one of: ' +
        Object.keys(FUNCTIONS).join(', '));
    }

    throw new Error('Unexpected "' + token.type + '"');
  };

  function parse(text) {
    if (!text || !text.trim()) {
      throw new Error('Type a formula first, for example x^3 - x - 2');
    }
    var parser = new Parser(tokenize(text));
    var tree = parser.parseExpression();
    if (parser.position < parser.tokens.length) {
      throw new Error('There is something extra after the end of the formula');
    }
    return tree;
  }

  function evaluate(node, x) {
    switch (node.type) {
      case 'number':
        return node.value;
      case 'x':
        return x;
      case 'negate':
        return -evaluate(node.operand, x);
      case 'call':
        return FUNCTIONS[node.name](evaluate(node.argument, x));
      case 'binary':
        var left = evaluate(node.left, x);
        var right = evaluate(node.right, x);
        switch (node.op) {
          case '+': return left + right;
          case '-': return left - right;
          case '*': return left * right;
          case '/': return left / right;
          case '^': return Math.pow(left, right);
        }
    }
    throw new Error('This part of the formula is not handled: ' + node.type);
  }

  // Small helper for the page and for the tests.
  function toFunction(text) {
    var tree = parse(text);
    return function (x) {
      return evaluate(tree, x);
    };
  }

  var api = { parse: parse, evaluate: evaluate, toFunction: toFunction };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.FunctionParser = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
