// SPDX-License-Identifier: MIT
//
// Test only. Runs inside gnome-shell and gives suite.js `testkit` over
// org.gnome.Shell.Eval, which only works in unsafe mode.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import * as PanelMenu from 'resource:///org/gnome/shell/ui/panelMenu.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

const now = () => GLib.get_monotonic_time();
const ICONS = ['mail-unread', 'camera-photo', 'printer', 'phone', 'media-optical',
    'audio-headphones', 'battery', 'computer', 'input-gaming', 'input-keyboard'];

let mouse = null;

// Where an item is drawn, and whether it got the width it wants.
function measure(actor) {
    const [x] = actor.get_transformed_position();
    const [, wanted] = actor.get_preferred_width(-1);
    return {x1: x, x2: x + actor.width, cut: actor.width < wanted - 0.5};
}
const shown = box => box.get_children().filter(c => c.visible).map(measure);

export default class Testkit extends Extension {
    enable() {
        mouse ??= global.stage.context.get_backend().get_default_seat()
            .create_virtual_device(Clutter.InputDeviceType.POINTER_DEVICE);
        this._items = [];
        this._pressed = [];

        const add = (side, child) => {
            const n = this._items.length;
            const item = new PanelMenu.Button(0, `test ${n}`, true);
            item.add_child(child);
            item.connect('button-press-event', () => this._pressed.push(n));
            this._items.push(item);
            Main.panel.addToStatusArea(`testkit-${n}`, item, side === 'left' ? -1 : 0, side);
            return item;
        };
        const testkit = globalThis.testkit = {
            ready: () => !Main.layoutManager._startingUp,
            hideOverview: () => Main.overview.hide(),
            setIcons: count => {
                testkit.clear();
                for (let i = 0; i < count; i++) {
                    add('right', new St.Icon({
                        icon_name: `${ICONS[i % ICONS.length]}-symbolic`,
                        style_class: 'system-status-icon',
                    }));
                }
            },
            addLabel: (side, text) => {
                this._label = new St.Label({text, y_align: Clutter.ActorAlign.CENTER});
                add(side, this._label);
            },
            setLabel: text => {
                this._label.text = text;
            },
            clear: () => this._items.splice(0).forEach(i => i.destroy()),
            setRtl: rtl => Main.panel.set_text_direction(
                rtl ? Clutter.TextDirection.RTL : Clutter.TextDirection.LTR),
            setExtension: (uuid, on) => {
                const manager = Main.extensionManager;
                return on ? manager.enableExtension(uuid) : manager.disableExtension(uuid);
            },
            active: uuid => Main.extensionManager.lookup(uuid)?.state === 1,
            measure: () => ({
                width: Main.panel.width,
                clock: measure(Main.panel.statusArea.dateMenu.container),
                left: shown(Main.panel._leftBox),
                right: shown(Main.panel._rightBox),
            }),
            click: x => {
                mouse.notify_absolute_motion(now(), x, Main.panel.height / 2);
                mouse.notify_button(now(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.PRESSED);
                mouse.notify_button(now(), Clutter.BUTTON_PRIMARY, Clutter.ButtonState.RELEASED);
            },
            pressed: () => this._pressed.splice(0),
            calendarOpen: () => Main.panel.statusArea.dateMenu.menu.isOpen,
            closeCalendar: () => Main.panel.statusArea.dateMenu.menu.close(),
        };
        global.context.unsafe_mode = true;
    }

    disable() {
        global.context.unsafe_mode = false;
        globalThis.testkit.clear();
        delete globalThis.testkit;
    }
}
