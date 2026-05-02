import { render, h } from 'preact';
import { html } from 'htm/preact';

export function mountComponent(Component, containerSelector, props = {}) {
  const container = document.querySelector(containerSelector);
  if (!container) return null;
  render(html`<${Component} ...${props} />`, container);
  return container;
}

export function unmountComponent(containerSelector) {
  const container = document.querySelector(containerSelector);
  if (!container) return;
  render(null, container);
}

export function createPreactMount(Component, containerSelector) {
  let mounted = false;
  return {
    mount(props = {}) {
      if (mounted) this.unmount();
      mountComponent(Component, containerSelector, props);
      mounted = true;
    },
    unmount() {
      unmountComponent(containerSelector);
      mounted = false;
    },
    update(props = {}) {
      if (!mounted) return;
      mountComponent(Component, containerSelector, props);
    },
    isMounted() {
      return mounted;
    },
  };
}
