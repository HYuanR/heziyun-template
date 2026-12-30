import { createApp } from 'vue';
import registerComponents from './arco-admin-components.js';
import registerTable from './arco-admin-table.js';

const mountedPages = new WeakSet();

function mount(root, options) {
    if (!root || mountedPages.has(root)) {
        return null;
    }

    // The surrounding admin shell still owns window.Vue and its Vue 2 instance.
    const container = document.createElement('div');
    container.className = 'huixin-arco-app';
    const app = createApp({ ...options, template: root.outerHTML });
    app.config.globalProperties.lang = window.lang;
    registerComponents(app);
    registerTable(app);
    root.replaceWith(container);
    const page = app.mount(container);
    mountedPages.add(page.$el);
    return page;
}

window.HuixinAdmin = { mount };
