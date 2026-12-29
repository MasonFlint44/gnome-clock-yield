// SPDX-License-Identifier: MIT
//
// The arithmetic, without any GNOME imports so it can be tested on its own.
//
// "Start" is the side with the workspace indicator and "end" the side with the
// status icons: left and right, or the other way around in right-to-left
// languages.

// panelWidth            the whole bar
// centerX1, centerX2    where GNOME put the clock's box
// startWidth, endWidth  what the boxes on either side would like to have
//
// Returns how far the clock moves toward the start, and how wide the end box
// can then be.
export function computeLayout({panelWidth, centerX1, centerX2, startWidth, endWidth, rtl}) {
    const beforeClock = rtl ? panelWidth - centerX2 : centerX1;
    const afterClock = rtl ? centerX1 : panelWidth - centerX2;
    const missing = Math.max(0, Math.ceil(endWidth - afterClock));
    const room = Math.max(0, Math.floor(beforeClock - startWidth));
    const shift = Math.min(missing, room);
    return {shift, endWidth: Math.min(endWidth, afterClock + shift)};
}
