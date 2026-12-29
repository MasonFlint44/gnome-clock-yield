// SPDX-License-Identifier: MIT
import System from 'system';
import {computeLayout} from '../extension/lib/layout.js';

// A 1000 px bar with a 100 px clock in the middle: 450 px on either side.
const bar = {panelWidth: 1000, centerX1: 450, centerX2: 550, startWidth: 100, endWidth: 200, rtl: false};

const cases = [
    ['room for everything', {}, {shift: 0, endWidth: 200}],
    ['icons fit exactly', {endWidth: 450}, {shift: 0, endWidth: 450}],
    ['icons need 50 more', {endWidth: 500}, {shift: 50, endWidth: 500}],
    ['stops at the start box', {endWidth: 900}, {shift: 350, endWidth: 800}],
    ['start box already touches the clock', {startWidth: 450, endWidth: 500}, {shift: 0, endWidth: 450}],
    ['start box is wider than its half', {startWidth: 600, endWidth: 500}, {shift: 0, endWidth: 450}],
    ['whole pixels, rounded so the icons fit', {endWidth: 450.3}, {shift: 1, endWidth: 450.3}],
    ['whole pixels, never into the start box', {startWidth: 100.5, endWidth: 900}, {shift: 349, endWidth: 799}],
    ['clock off center (a dock beside the bar)', {centerX1: 480, centerX2: 580, endWidth: 450}, {shift: 30, endWidth: 450}],
    ['right to left', {rtl: true, endWidth: 500}, {shift: 50, endWidth: 500}],
    ['right to left, clock off center', {rtl: true, centerX1: 480, centerX2: 580, endWidth: 500}, {shift: 20, endWidth: 500}],
    ['right to left, stops at the start box', {rtl: true, endWidth: 900}, {shift: 350, endWidth: 800}],
];

let failed = 0;
for (const [name, change, expected] of cases) {
    const got = JSON.stringify(computeLayout({...bar, ...change}));
    const ok = got === JSON.stringify(expected);
    print(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok ? '' : `: got ${got}`}`);
    failed += ok ? 0 : 1;
}
print(`${cases.length - failed} of ${cases.length} passed`);
System.exit(failed ? 1 : 0);
