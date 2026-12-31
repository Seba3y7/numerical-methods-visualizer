# numerical methods visualizer

A web page that solves f(x) = 0 with the three methods from my numerical methods course, shows every iteration in a table, and plots the function with the guesses and the error.

Live: https://seba3y7.github.io/numerical-methods-visualizer/

![Numerical methods visualizer](screenshot.png)

## The problem

On paper, bisection, Newton-Raphson and the secant method look like three sets of steps that all end at the same root. You cannot see from the homework that one takes twenty iterations and another takes four, or why the error plot of bisection is a straight line. I built this to see the difference instead of reading about it.

It is for students taking numerical methods, and for anyone who wants to try a method on their own function without writing code.

## How it works

A small parser written by hand turns the formula you type into a tree and evaluates it, so nothing is passed to `eval()`. Each method returns every iteration it made, and the page draws the table and both charts from that list.

## Features

- Bisection, Newton-Raphson and secant, with the start values each one needs.
- An iteration table with x, f(x) and the step size.
- The function plotted with the guesses marked and the root highlighted.
- The error plotted on a log scale, which is where the difference between the methods shows.
- A formula box that understands `+ - * / ^`, brackets, `x`, `pi`, `e` and `sin cos tan sqrt exp abs ln log`.
- Clear messages instead of a wrong answer: no sign change for bisection, a flat derivative, or too many iterations.

## Run it

Open `index.html` in a browser. There is nothing to install and no build step. Type a formula, pick a method, press Solve.

Write `2*x`, not `2x`. `log` is base 10 and `ln` is the natural one.

## Tests

```bash
npm test
```

19 tests for the parser and for the three methods, checked against functions whose roots I already knew.

## Tech stack

Plain JavaScript, canvas for the charts, CSS for the page. No libraries, no build step. Tests with `node --test`.

## What I would improve next

Newton-Raphson uses a central difference instead of a real derivative, so the slope is an approximation, and there is no false position or fixed point method to compare against.
