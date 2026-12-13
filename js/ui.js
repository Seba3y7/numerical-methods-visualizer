// Connects the form to the methods and the plots.
(function () {
  'use strict';

  var form = document.getElementById('solver-form');
  var formulaInput = document.getElementById('function');
  var methodSelect = document.getElementById('method');
  var statusLine = document.getElementById('status');
  var tableBody = document.querySelector('#iterations tbody');
  var functionCanvas = document.getElementById('function-plot');
  var errorCanvas = document.getElementById('error-plot');

  var lastRun = null;

  function showRowsFor(method) {
    var rows = document.querySelectorAll('[data-for]');
    for (var i = 0; i < rows.length; i++) {
      rows[i].hidden = rows[i].getAttribute('data-for') !== method;
    }
  }

  function readNumber(id, label) {
    var input = document.getElementById(id);
    var value = Number(input.value);
    if (input.value.trim() === '' || !isFinite(value)) {
      throw new Error('Please put a number in ' + label);
    }
    return value;
  }

  function formatX(value) {
    if (!isFinite(value)) return String(value);
    return String(Number(value.toPrecision(12)));
  }

  function pickRange(values) {
    var finite = values.filter(function (value) { return isFinite(value); });
    var low = Math.min.apply(null, finite);
    var high = Math.max.apply(null, finite);
    var span = high - low;

    if (!(span > 0)) {
      span = 1;
    }

    // Newton and secant can zoom in very close, and then the curve looks like a
    // straight line. Keep at least half of the distance from the origin visible.
    span = Math.max(span, Math.abs(high) * 0.5, 0.5);

    var middle = (low + high) / 2;
    var padding = span * 0.6;

    return { xMin: middle - padding, xMax: middle + padding };
  }

  function setStatus(text, kind) {
    statusLine.textContent = text;
    statusLine.className = 'status' + (kind ? ' status-' + kind : '');
  }

  function fillTable(iterations) {
    tableBody.textContent = '';

    for (var i = 0; i < iterations.length; i++) {
      var row = iterations[i];
      var tr = document.createElement('tr');
      var cells = [
        String(row.n),
        formatX(row.x),
        Plots.formatNumber(row.fx),
        Plots.formatNumber(row.error)
      ];

      for (var j = 0; j < cells.length; j++) {
        var td = document.createElement('td');
        td.textContent = cells[j];
        tr.appendChild(td);
      }

      tableBody.appendChild(tr);
    }
  }

  function solve() {
    var method = methodSelect.value;
    var f;
    var result;
    var starts;

    showRowsFor(method);
    tableBody.textContent = '';
    setStatus('', '');

    try {
      f = FunctionParser.toFunction(formulaInput.value);
    } catch (error) {
      setStatus('I could not read the formula: ' + error.message, 'error');
      Plots.drawErrorPlot(errorCanvas, { iterations: [] });
      return;
    }

    var options = {
      tolerance: readNumber('tolerance', 'the tolerance'),
      maxIterations: readNumber('max-iterations', 'the maximum number of iterations')
    };

    try {
      if (method === 'bisection') {
        var a = readNumber('a', 'a');
        var b = readNumber('b', 'b');
        starts = [a, b];
        result = RootFinders.bisection(f, a, b, options);
      } else if (method === 'newton') {
        var x0 = readNumber('x0-newton', 'x0');
        starts = [x0];
        result = RootFinders.newton(f, x0, options);
      } else {
        var s0 = readNumber('x0-secant', 'x0');
        var s1 = readNumber('x1-secant', 'x1');
        starts = [s0, s1];
        result = RootFinders.secant(f, s0, s1, options);
      }
    } catch (error) {
      setStatus(error.message, 'error');
      return;
    }

    var guesses = starts.slice();
    for (var i = 0; i < result.iterations.length; i++) {
      guesses.push(result.iterations[i].x);
    }

    var last = result.iterations[result.iterations.length - 1];
    var rangeValues = guesses.slice();
    if (result.root !== null) rangeValues.push(result.root);
    var range = pickRange(rangeValues);

    lastRun = {
      f: f,
      xMin: range.xMin,
      xMax: range.xMax,
      root: result.root,
      guesses: guesses,
      iterations: result.iterations
    };

    Plots.drawFunctionPlot(functionCanvas, lastRun);
    Plots.drawErrorPlot(errorCanvas, { iterations: result.iterations });
    fillTable(result.iterations);

    if (result.converged) {
      setStatus(
        'Converged to x = ' + formatX(result.root) + ' in ' + result.iterations.length +
        ' iteration' + (result.iterations.length === 1 ? '' : 's') +
        ', f(x) = ' + Plots.formatNumber(last ? last.fx : f(result.root)),
        'ok'
      );
    } else if (result.iterations.length > 0) {
      setStatus(
        'Did not converge: ' + result.reason + '. Last guess was x = ' + formatX(last.x) + '.',
        'warn'
      );
    } else {
      setStatus('Did not start: ' + result.reason, 'error');
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    solve();
  });

  methodSelect.addEventListener('change', solve);

  var resizeTimer = null;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (!lastRun) return;
      Plots.drawFunctionPlot(functionCanvas, lastRun);
      Plots.drawErrorPlot(errorCanvas, { iterations: lastRun.iterations });
    }, 150);
  });

  showRowsFor(methodSelect.value);
  solve();
})();
