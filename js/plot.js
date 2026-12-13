// Drawing the two charts with the canvas API. No chart library, just lines.
(function (global) {
  'use strict';

  var COLORS = {
    curve: '#2f6feb',
    guess: '#d9480f',
    root: '#0b7285',
    axis: '#495057',
    grid: '#e9ecef',
    text: '#495057'
  };

  function prepare(canvas) {
    var rect = canvas.getBoundingClientRect();
    var width = rect.width || canvas.width;
    var height = rect.height || canvas.height;
    var ratio = global.devicePixelRatio || 1;

    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);

    var ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.font = '12px system-ui, -apple-system, Segoe UI, sans-serif';

    return { ctx: ctx, width: width, height: height };
  }

  // A step for the grid that is 1, 2 or 5 times a power of ten.
  function niceStep(range, targetLines) {
    var rough = range / Math.max(targetLines, 1);
    var power = Math.pow(10, Math.floor(Math.log10(rough)));
    var scaled = rough / power;

    if (scaled < 1.5) return power;
    if (scaled < 3.5) return 2 * power;
    if (scaled < 7.5) return 5 * power;
    return 10 * power;
  }

  function formatNumber(value) {
    if (value === 0) return '0';
    var size = Math.abs(value);
    if (size >= 10000 || size < 0.001) {
      return value.toExponential(2).replace('e+', 'e');
    }
    var text = value.toPrecision(4);
    return String(Number(text));
  }

  function drawAxes(ctx, box, xMin, xMax, yMin, yMax) {
    var toX = function (x) { return box.left + (x - xMin) / (xMax - xMin) * box.width; };
    var toY = function (y) { return box.top + (yMax - y) / (yMax - yMin) * box.height; };

    var xStep = niceStep(xMax - xMin, 6);
    var yStep = niceStep(yMax - yMin, 5);

    ctx.lineWidth = 1;
    ctx.strokeStyle = COLORS.grid;
    ctx.fillStyle = COLORS.text;

    var index;
    for (index = Math.ceil(xMin / xStep); index * xStep <= xMax; index++) {
      var x = index * xStep;
      var px = toX(x);
      ctx.beginPath();
      ctx.moveTo(px, box.top);
      ctx.lineTo(px, box.top + box.height);
      ctx.stroke();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatNumber(x), px, box.top + box.height + 6);
    }

    for (index = Math.ceil(yMin / yStep); index * yStep <= yMax; index++) {
      var y = index * yStep;
      var py = toY(y);
      ctx.beginPath();
      ctx.moveTo(box.left, py);
      ctx.lineTo(box.left + box.width, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(formatNumber(y), box.left - 8, py);
    }

    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath();
    if (yMin <= 0 && yMax >= 0) {
      ctx.moveTo(box.left, toY(0));
      ctx.lineTo(box.left + box.width, toY(0));
    }
    if (xMin <= 0 && xMax >= 0) {
      ctx.moveTo(toX(0), box.top);
      ctx.lineTo(toX(0), box.top + box.height);
    }
    ctx.stroke();

    return { toX: toX, toY: toY };
  }

  function drawFunctionPlot(canvas, data) {
    var view = prepare(canvas);
    var ctx = view.ctx;
    var box = {
      left: 58,
      top: 14,
      width: view.width - 58 - 18,
      height: view.height - 14 - 32
    };

    if (box.width <= 0 || box.height <= 0) return;

    var f = data.f;
    var xMin = data.xMin;
    var xMax = data.xMax;
    var samples = [];
    var i;

    for (i = 0; i <= 500; i++) {
      var x = xMin + (xMax - xMin) * i / 500;
      samples.push({ x: x, y: f(x) });
    }

    var values = samples
      .map(function (point) { return point.y; })
      .filter(function (value) { return isFinite(value); })
      .sort(function (a, b) { return a - b; });

    if (values.length === 0) {
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = 'center';
      ctx.fillText('f(x) has no finite values in this range', view.width / 2, view.height / 2);
      return;
    }

    // Trim the extreme values so one asymptote does not flatten the whole plot.
    var low = values[Math.floor(values.length * 0.03)];
    var high = values[Math.floor(values.length * 0.97)];
    var yMin = Math.min(low, 0);
    var yMax = Math.max(high, 0);

    if (yMax - yMin < 1e-9) {
      yMin -= 1;
      yMax += 1;
    }

    var padding = (yMax - yMin) * 0.12;
    yMin -= padding;
    yMax += padding;

    var scale = drawAxes(ctx, box, xMin, xMax, yMin, yMax);

    // The function itself.
    ctx.strokeStyle = COLORS.curve;
    ctx.lineWidth = 2;
    ctx.beginPath();
    var started = false;

    for (i = 0; i < samples.length; i++) {
      var point = samples[i];
      if (!isFinite(point.y)) {
        started = false;
        continue;
      }
      var px = scale.toX(point.x);
      var py = scale.toY(point.y);
      if (py < box.top - 4000 || py > box.top + box.height + 4000) {
        started = false;
        continue;
      }
      if (started) {
        ctx.lineTo(px, py);
      } else {
        ctx.moveTo(px, py);
        started = true;
      }
    }
    ctx.stroke();

    // Each guess: a mark on the x axis and a thin line up to the curve.
    var guesses = data.guesses || [];
    ctx.strokeStyle = COLORS.guess;
    ctx.fillStyle = COLORS.guess;
    ctx.lineWidth = 1;

    for (i = 0; i < guesses.length; i++) {
      var guess = guesses[i];
      if (!isFinite(guess) || guess < xMin || guess > xMax) continue;
      var gx = scale.toX(guess);
      var gy = scale.toY(0);
      var fy = f(guess);

      if (isFinite(fy)) {
        var curveY = scale.toY(fy);
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx, curveY);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.beginPath();
      ctx.arc(gx, gy, 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // The root, once a method found one.
    if (typeof data.root === 'number' && isFinite(data.root) &&
        data.root >= xMin && data.root <= xMax) {
      var rx = scale.toX(data.root);
      ctx.strokeStyle = COLORS.root;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(rx, box.top);
      ctx.lineTo(rx, box.top + box.height);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = COLORS.root;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('root ' + String(Number(data.root.toPrecision(6))), rx, box.top + 12);
    }
  }

  function drawErrorPlot(canvas, data) {
    var view = prepare(canvas);
    var ctx = view.ctx;
    var box = {
      left: 66,
      top: 14,
      width: view.width - 66 - 18,
      height: view.height - 14 - 32
    };

    if (box.width <= 0 || box.height <= 0) return;

    var iterations = data.iterations || [];

    if (iterations.length === 0) {
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = 'center';
      ctx.fillText('No iterations to plot', view.width / 2, view.height / 2);
      return;
    }

    var logs = iterations.map(function (row) {
      return Math.log10(Math.max(row.error, 1e-16));
    });

    var yMax = Math.ceil(Math.max.apply(null, logs));
    var yMin = Math.floor(Math.min.apply(null, logs));

    if (yMax - yMin < 1) {
      yMin = yMax - 1;
    }

    var xMin = 0.5;
    var xMax = iterations.length + 0.5;

    var toX = function (n) { return box.left + (n - xMin) / (xMax - xMin) * box.width; };
    var toY = function (logValue) { return box.top + (yMax - logValue) / (yMax - yMin) * box.height; };

    ctx.lineWidth = 1;
    ctx.strokeStyle = COLORS.grid;
    ctx.fillStyle = COLORS.text;

    for (var power = yMin; power <= yMax; power++) {
      var py = toY(power);
      ctx.beginPath();
      ctx.moveTo(box.left, py);
      ctx.lineTo(box.left + box.width, py);
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText('1e' + power, box.left - 8, py);
    }

    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath();
    ctx.moveTo(box.left, box.top);
    ctx.lineTo(box.left, box.top + box.height);
    ctx.stroke();

    for (var i = 0; i < iterations.length; i++) {
      var n = iterations[i].n;
      var px = toX(n);
      ctx.fillStyle = COLORS.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      if (iterations.length <= 12 || n % Math.ceil(iterations.length / 10) === 0) {
        ctx.fillText(String(n), px, box.top + box.height + 6);
      }
    }

    ctx.strokeStyle = COLORS.curve;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var j = 0; j < iterations.length; j++) {
      var pointX = toX(iterations[j].n);
      var pointY = toY(logs[j]);
      if (j === 0) ctx.moveTo(pointX, pointY);
      else ctx.lineTo(pointX, pointY);
    }
    ctx.stroke();

    ctx.fillStyle = COLORS.curve;
    for (var k = 0; k < iterations.length; k++) {
      ctx.beginPath();
      ctx.arc(toX(iterations[k].n), toY(logs[k]), 3, 0, Math.PI * 2);
      ctx.fill();
    }

  }

  var api = {
    drawFunctionPlot: drawFunctionPlot,
    drawErrorPlot: drawErrorPlot,
    formatNumber: formatNumber
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    global.Plots = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
