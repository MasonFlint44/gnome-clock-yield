// SPDX-License-Identifier: MIT
//
// GNOME keeps the clock centered and gives each side at most half of what's
// left, so many status icons get cut off next to empty space. This replaces the
// layout managers of the clock's box and the icons' box with ones that place
// their contents outside the box GNOME gave them when the icons need it.

import Clutter from 'gi://Clutter';
import GLib from 'gi://GLib';
import GObject from 'gi://GObject';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {computeLayout} from './lib/layout.js';

const isRtl = panel => panel.get_text_direction() === Clutter.TextDirection.RTL;

function panelLayout(panel) {
    const center = panel._centerBox.allocation;
    const [, startWidth] = panel._leftBox.get_preferred_width(-1);
    const [, endWidth] = panel._rightBox.get_preferred_width(-1);
    return computeLayout({
        panelWidth: panel.width,
        centerX1: center.x1,
        centerX2: center.x2,
        startWidth,
        endWidth,
        rtl: isRtl(panel),
    });
}

const CenterLayout = GObject.registerClass(
class ClockYieldCenterLayout extends Clutter.BoxLayout {
    vfunc_allocate(container, box) {
        this.shift = panelLayout(Main.panel).shift;
        const offset = isRtl(Main.panel) ? this.shift : -this.shift;
        const moved = box.copy();
        moved.x1 += offset;
        moved.x2 += offset;
        super.vfunc_allocate(container, moved);
    }
});

const EndLayout = GObject.registerClass(
class ClockYieldEndLayout extends Clutter.BoxLayout {
    vfunc_allocate(container, box) {
        const {shift, endWidth} = panelLayout(Main.panel);
        const extra = Math.max(0, endWidth - container.allocation.get_width());
        const wider = box.copy();
        if (isRtl(Main.panel))
            wider.x2 += extra;
        else
            wider.x1 -= extra;
        super.vfunc_allocate(container, wider);

        if (shift !== this.centerLayout.shift)
            this._relayoutClock();
    }

    // GNOME doesn't lay out the clock again when only the icons changed. Asking
    // for that has to wait until the current layout pass is over.
    _relayoutClock() {
        this._idleId ??= GLib.idle_add(GLib.PRIORITY_DEFAULT, () => {
            this._idleId = null;
            Main.panel._centerBox.queue_relayout();
            return GLib.SOURCE_REMOVE;
        });
    }

    stop() {
        if (this._idleId)
            GLib.source_remove(this._idleId);
        this._idleId = null;
    }
});

function replaceLayout(box, Layout) {
    const original = box.layout_manager;
    const {orientation, spacing, homogeneous} = original;
    const replacement = new Layout({orientation, spacing, homogeneous});
    box.layout_manager = replacement;
    return {box, original, replacement};
}

export default class ClockYield extends Extension {
    enable() {
        const {_centerBox: centerBox, _rightBox: endBox} = Main.panel;
        this._center = replaceLayout(centerBox, CenterLayout);
        this._end = replaceLayout(endBox, EndLayout);
        this._end.replacement.centerLayout = this._center.replacement;
    }

    disable() {
        this._end.replacement.stop();
        for (const {box, original, replacement} of [this._center, this._end]) {
            // The theme may have changed it in the meantime.
            original.spacing = replacement.spacing;
            box.layout_manager = original;
        }
        this._center = null;
        this._end = null;
    }
}
