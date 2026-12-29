# Real GNOME Shell. run.sh picks the Fedora release that has the wanted
# version. Nothing else is pinned: a fresh build (as CI does) tests whatever
# that release ships now.
ARG FEDORA
FROM fedora:${FEDORA}
RUN set -eux; \
    dnf -y install --setopt=install_weak_deps=False \
        gnome-shell dbus-daemon glib2 dconf mesa-dri-drivers util-linux \
        procps-ng dejavu-sans-fonts; \
    dnf clean all; \
    useradd -m -u 1000 tester
ENTRYPOINT ["/tests/harness/entrypoint.sh"]
