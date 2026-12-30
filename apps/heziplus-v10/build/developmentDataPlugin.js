import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

export function developmentDataPlugin() {
  const dataFile = resolve(import.meta.dirname, '../dev/heziyunData.js')
  const standaloneLayoutEntries = new Set(['/header.html', '/footer.html'])
  const embeddedEntries = new Set(['/goods_iframe.html', '/clientarea.html'])

  return {
    name: 'heziplus-development-data',
    apply: 'serve',

    configureServer(server) {
      server.watcher.add(dataFile)
      server.watcher.on('change', (changedFile) => {
        if (resolve(changedFile) === dataFile) {
          server.ws.send({ type: 'full-reload' })
        }
      })
    },

    transformIndexHtml: {
      order: 'pre',
      handler(_html, context) {
        if (context.path === '/product-module.html') return []

        const data = readFileSync(dataFile, 'utf8')
        const tags = [
          {
            tag: 'meta',
            attrs: { name: 'hezi-cart-url', content: data.match(/var\s+cart_url\s*=\s*['"]?([01])/)?.[1] || '0' },
            injectTo: 'head-prepend',
          },
          {
            tag: 'script',
            attrs: { id: 'Heziyun-data' },
            children: data,
            injectTo: 'head-prepend',
          },
        ]

        const isClientarea = context.path === '/clientarea.html'
        if (isClientarea || context.path.toLowerCase() === '/goodslist.html') {
          tags.push({
            tag: 'meta',
            attrs: { name: 'hezi-client-url', content: data.match(/^\s*var\s+client_url\s*=\s*['"]([01])['"]/m)?.[1] || '1' },
            injectTo: 'head-prepend',
          })
        }

        const isCart = isClientarea &&
          new URL(context.originalUrl || context.path, 'http://localhost').searchParams.get('view') === 'cart'

        if (isCart || (!standaloneLayoutEntries.has(context.path) && !embeddedEntries.has(context.path))) {
          tags.push(
            {
              tag: 'div',
              attrs: { id: 'header' },
              injectTo: 'body-prepend',
            },
            {
              tag: 'script',
              attrs: {
                type: 'module',
                src: '/src/views/header/index.js',
              },
              injectTo: 'body-prepend',
            },
            {
              tag: 'div',
              attrs: { id: 'footer' },
              injectTo: 'body',
            },
            {
              tag: 'script',
              attrs: {
                type: 'module',
                src: '/src/views/footer/index.js',
              },
              injectTo: 'body',
            },
          )
        }

        return tags
      },
    },
  }
}
