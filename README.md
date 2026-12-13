# numerical methods visualizer

A small web page that solves f(x) = 0 with three methods from my numerical methods course: bisection, Newton-Raphson and the secant method. It shows the iterations in a table, draws the function with the guesses on it, and draws the error on a log scale so you can see how fast each method gets there.

I built it to practise JavaScript, and to see how the three methods actually behave instead of only solving them by hand on paper.

Live version: https://seba3y7.github.io/numerical-methods-visualizer/

## How to run it

Open `index.html` in a browser. There is nothing to install and no build step.

Type a formula in the first box, pick a method, press Solve.

The formula box understands `+ - * / ^`, brackets, `x`, the constants `pi` and `e`, and the functions `sin cos tan sqrt exp abs ln log` (`log` is base 10). Write `2*x`, not `2x`.

## What each file does

- `index.html` and `css/style.css`: the page and its styling.
- `js/parser.js`: turns the text you type into a tree and evaluates it. I wrote this by hand instead of using `eval()`, so a formula cannot run code.
- `js/methods.js`: the three methods. Each one returns every iteration it made, so the page can show the table and the plots.
- `js/plot.js`: the two charts, drawn with the canvas API.
- `js/ui.js`: reads the form, calls the method, fills the table and the charts.

## Tests

```
npm test
```

or `node --test` in the project folder if you do not want to use npm. The tests check the parser and the three methods against functions whose roots I know.

## Some notes

- Bisection needs a sign change on [a, b]. If f(a) and f(b) have the same sign, the page says so and stops.
- Newton-Raphson uses a numeric derivative (central difference) instead of asking for f'(x). That means it works on any formula you type, but the slope is an approximation.
- All three methods stop when the step is smaller than the tolerance or when f(x) is already below it. Bisection stops when the half interval is smaller than the tolerance.
- If a method runs away or divides by zero, the page says that instead of printing a number that is not a root.

## What I learned

- Writing a parser by hand is not that bad once you split it into tokens and then one function per precedence level.
- The error plot makes the difference between the methods obvious. Newton drops in a few steps, bisection is a straight line on the log plot, secant is in between. That is what the theory says (quadratic, linear, superlinear) but seeing it is different.
- Most of the work was in the edge cases, not in the formulas: no sign change, flat derivative, too many iterations.
