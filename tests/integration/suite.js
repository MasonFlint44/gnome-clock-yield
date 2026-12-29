// SPDX-License-Identifier: MIT
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

const UUID = GLib.getenv('UUID');
const RUN = GLib.getenv('RUN');
const FEW = 3;
const MANY = 14;        // more than half the bar, but fits once the clock moves
const TOO_MANY = 30;    // more than the whole bar

const sleep = ms => GLib.usleep(ms * 1000);

function call(iface, path, method, params) {
    return Gio.DBus.session.call_sync(iface, path, iface, method, params,
        null, Gio.DBusCallFlags.NO_AUTO_START, 10000, null).recursiveUnpack();
}

function shell(js) {
    const [ok, out] = call('org.gnome.Shell', '/org/gnome/Shell', 'Eval',
        new GLib.Variant('(s)', [js]));
    if (!ok)
        throw new Error(`in gnome-shell: ${out || 'Eval refused'}  <- ${js}`);
    return out ? JSON.parse(out) : null;
}

let rtl = false;

// Runs something in the shell, then measures the bar once it's laid out. In
// right-to-left the numbers are mirrored, so the tests can say "left" and
// "right" as if it were left-to-right.
function bar(js) {
    shell(js);
    sleep(400);
    const m = shell('testkit.measure()');
    if (!rtl)
        return m;
    const mirror = i => ({x1: m.width - i.x2, x2: m.width - i.x1, cut: i.cut});
    return {width: m.width, clock: mirror(m.clock), left: m.left.map(mirror), right: m.right.map(mirror)};
}

function click(item, m) {
    shell(`testkit.click(${rtl ? m.width - middle(item) : middle(item)})`);
    sleep(300);
}

function screenshot(name) {
    call('org.gnome.Shell.Screenshot', '/org/gnome/Shell/Screenshot', 'Screenshot',
        new GLib.Variant('(bbs)', [false, false, `${RUN}/${name}.png`]));
}

function check(what, ok, m) {
    if (!ok)
        throw new Error(`expected ${what}; measured ${JSON.stringify(m)}`);
}

const middle = item => (item.x1 + item.x2) / 2;
const centered = m => Math.abs(middle(m.clock) - m.width / 2) <= 1;
const anyCut = m => m.right.some(i => i.cut);
const overlap = (a, b) => a.x1 < b.x2 - 0.5 && b.x1 < a.x2 - 0.5;
const clockCovered = m => [...m.left, ...m.right].some(i => overlap(i, m.clock));
const inside = m => [...m.left, ...m.right].every(i => i.x1 >= -0.5 && i.x2 <= m.width + 0.5);

function movedAside(m) {
    check('no icon cut off', !anyCut(m), m);
    check('nothing over the clock', !clockCovered(m), m);
    check('everything on the bar', inside(m), m);
    check('the clock to have moved', !centered(m), m);
}

const tests = {
    'without the extension, GNOME cuts icons off'() {
        shell(`testkit.setExtension('${UUID}', false)`);
        const m = bar(`testkit.setIcons(${MANY})`);
        screenshot('before');
        check('a centered clock', centered(m), m);
        check('icons cut off or over the clock', anyCut(m) || clockCovered(m), m);
    },
    'the clock stays centered while the icons fit'() {
        const m = bar(`testkit.setIcons(${FEW})`);
        check('a centered clock', centered(m) && !anyCut(m), m);
    },
    'the clock makes room for many icons'() {
        const m = bar(`testkit.setIcons(${MANY})`);
        screenshot('after');
        movedAside(m);
        const gap = Math.min(...m.right.map(i => i.x1)) - m.clock.x2;
        check('the clock right next to the icons', Math.abs(gap) <= 1.5, m);
    },
    'the clock goes back when icons leave'() {
        bar(`testkit.setIcons(${MANY})`);
        const m = bar(`testkit.setIcons(${FEW})`);
        check('a centered clock', centered(m), m);
    },
    'the clock follows an item that changes width'() {
        shell(`testkit.setIcons(${MANY - 4})`);
        const before = bar("testkit.addLabel('right', 'x')");
        const wide = bar("testkit.setLabel('x'.repeat(20))");
        movedAside(wide);
        check('the clock further left', wide.clock.x1 < before.clock.x1 - 50, wide);
        const after = bar("testkit.setLabel('x')");
        check('the clock back where it was', Math.abs(after.clock.x1 - before.clock.x1) <= 1, after);
    },
    'the clock stops at the items on the other side'() {
        shell(`testkit.setIcons(${MANY})`);
        const m = bar("testkit.addLabel('left', 'x'.repeat(30))");
        check('nothing over the clock from the left', !m.left.some(i => overlap(i, m.clock)), m);
        check('the left items at full width', !m.left.some(i => i.cut), m);
    },
    'far too many icons leave the clock and the other side alone'() {
        const m = bar(`testkit.setIcons(${TOO_MANY})`);
        check('nothing over the clock from the left', !m.left.some(i => overlap(i, m.clock)), m);
        check('the clock on the bar', m.clock.x1 >= 0 && !m.clock.cut, m);
    },
    'clicks land on the moved clock and the icon next to it'() {
        const m = bar(`testkit.setIcons(${MANY})`);
        shell('testkit.pressed()');
        const icons = [...m.right].sort((a, b) => a.x1 - b.x1);
        click(icons[0], m);
        check('the icon next to the clock to be pressed', shell('testkit.pressed()').length === 1, m);
        click(m.clock, m);
        const open = shell('testkit.calendarOpen()');
        shell('testkit.closeCalendar()');
        check('the calendar to open', open, m);
    },
    'turning it off restores the stock layout, and on again works'() {
        bar(`testkit.setIcons(${MANY})`);
        const off = bar(`testkit.setExtension('${UUID}', false)`);
        check('a centered clock', centered(off), off);
        movedAside(bar(`testkit.setExtension('${UUID}', true)`));
    },
};

const names = Object.keys(tests);
let failed = 0;

function reset() {
    shell('testkit.clear()');
    shell(`testkit.setRtl(${rtl})`);
    shell(`testkit.setExtension('${UUID}', true)`);
    sleep(300);
    if (!shell(`testkit.active('${UUID}')`))
        throw new Error('the extension is not active');
}

for (let i = 0; ; i++) {
    try {
        if (shell('testkit.ready()'))
            break;
    } catch (e) {
        if (i > 150)
            throw e;
    }
    sleep(200);
}
shell('testkit.hideOverview()');
sleep(1000);

for (rtl of [false, true]) {
    for (const name of names) {
        const full = rtl ? `right to left: ${name}` : name;
        try {
            reset();
            tests[name]();
            print(`ok   ${full}`);
        } catch (e) {
            failed++;
            print(`FAIL ${full}\n     ${e.message}`);
            screenshot(`failed-${failed}`);
        }
        // Keep the left-to-right pictures for the README.
        if (rtl)
            continue;
        for (const pic of ['before', 'after']) {
            const file = Gio.File.new_for_path(`${RUN}/${pic}.png`);
            if (file.query_exists(null))
                file.move(Gio.File.new_for_path(`${RUN}/readme-${pic}.png`), Gio.FileCopyFlags.OVERWRITE, null, null);
        }
    }
}
print(`${names.length * 2 - failed} of ${names.length * 2} passed`);
System.exit(failed ? 1 : 0);
