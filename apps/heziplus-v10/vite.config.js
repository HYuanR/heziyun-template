import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ArcoResolver } from 'unplugin-vue-components/resolvers'
import { developmentDataPlugin } from './build/developmentDataPlugin.js'
import { deploymentHtmlPlugin } from './build/deploymentHtmlPlugin.js'
import { themeHtmlPlugin } from './build/themeHtmlPlugin.js'
import { arcoOnDemandPlugin } from './build/arcoOnDemandPlugin.js'

export default defineConfig(({ mode }) => {
  const isProd = mode === 'production'

  return {
    plugins: [
      themeHtmlPlugin(),
      developmentDataPlugin(),
      vue(),

      AutoImport({
        imports: [
          'vue',
          {
            '@arco-design/web-vue': [
              'Message',
              'Notification',
              'Modal',
            ],
          },
        ],
        dts: 'src/auto-imports.d.ts',
      }),

      Components({
        dts: 'src/components.d.ts',
        resolvers: [
          ArcoResolver({
            sideEffect: true,
            resolveIcons: true,
          }),
        ],
        dirs: ['src/components'],
        extensions: ['vue', 'js', 'ts', 'jsx', 'tsx'],
        include: [/\.vue$/, /\.vue\?vue/],
        exclude: [/node_modules/],
        deep: true,
      }),
      arcoOnDemandPlugin(),
      deploymentHtmlPlugin(),
    ],

    base: isProd ? '/web/HeziPlus/' : './',

    build: {
      outDir: 'HeziPlus',
      // 打包语法不可修改 否则会导致苹果手机出现空白
      target: ['es2015', 'safari12'],
      minify: 'terser',
      sourcemap: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1500,
      reportCompressedSize: false,
      modulePreload: { polyfill: true },

      terserOptions: {
        compress: {
          drop_console: true,
          drop_debugger: true,
          pure_funcs: [
            'console.log',
            'console.info',
            'console.debug',
            'console.warn',
          ],
          passes: 2,
        },
        mangle: {
          safari10: true,
          toplevel: false,
        },
        format: {
          comments: false,
        },
      },

      rollupOptions: {
        input: {
          header: resolve(__dirname, 'header.html'),
          footer: resolve(__dirname, 'footer.html'),
          index: resolve(__dirname, 'index.html'),
          agent: resolve(__dirname, 'agent.html'),
          cloudGuide: resolve(__dirname, 'cloudGuide.html'),
          goodsList: resolve(__dirname, 'goodsList.html'),
          goods: resolve(__dirname, 'goods.html'),
          goods_iframe: resolve(__dirname, 'goods_iframe.html'),
          index_iframe: resolve(__dirname, 'index_iframe.html'),
          shoppingCar: resolve(__dirname, 'shoppingCar.html'),
          settlement: resolve(__dirname, 'settlement.html'),
          clientarea: resolve(__dirname, 'clientarea.html'),
          productModule: resolve(__dirname, 'product-module.html'),
          bt: resolve(__dirname, 'bt.html'),
          company: resolve(__dirname, 'company.html'),
          cpsExtension: resolve(__dirname, 'cpsExtension.html'),
          document: resolve(__dirname, 'document.html'),
          ecommerce: resolve(__dirname, 'ecommerce.html'),
          finance: resolve(__dirname, 'finance.html'),
          gamePlan: resolve(__dirname, 'gamePlan.html'),
          guarantee: resolve(__dirname, 'guarantee.html'),
          mobile: resolve(__dirname, 'mobile.html'),
          new_Smell: resolve(__dirname, 'new_Smell.html'),
          newsDetail: resolve(__dirname, 'newsDetail.html'),
          website: resolve(__dirname, 'website.html'),
          theServer: resolve(__dirname, 'theServer.html'),
          domain: resolve(__dirname, 'domain.html'),
        },

        output: {
          chunkFileNames: 'assets/js/[hash].js',
          entryFileNames: 'assets/js/[hash].js',
          assetFileNames: 'assets/[ext]/[hash].[ext]',

          manualChunks(id) {
            if (id.includes('/node_modules/lottie-web/')) return 'lottie-player'
            // Keep the shared CommonJS helpers out of the on-demand player.
            if (id.includes('commonjsHelpers.js')) return 'vendor'
            // Member routes should not preload the carousel and image viewer.
            if (id.includes('/node_modules/swiper/')) return 'swiper'
            if (id.includes('/node_modules/vue-easy-lightbox/')) return 'lightbox'
            if (id.includes('/node_modules/qrcode/')) return 'qrcode'
            // These icons already load on every storefront page. Keep other icons on demand.
            if (/\/@arco-design\/web-vue\/es\/icon\/icon-(?:eye|eye-invisible|close|down|info-circle-fill|right|more)\//.test(id)) return 'arco-common-icons'
            if (id.includes('/node_modules/@arco-design/')) return
            if (id.includes('node_modules')) {
              return 'vendor'
            }
          },

          compact: true,
        },

      },
    },

    resolve: {
      alias: {
        '@': resolve(__dirname, './src'),
        // Browser fixtures served in development also mount inline Vue templates.
        ...(!isProd && { vue: 'vue/dist/vue.esm-bundler.js' }),
      },
    },

    server: {
      host: '127.0.0.1',
      port: 5173,
      open: false,
      cors: true,
      proxy: {
        '/captcha': { target: 'http://127.0.0.1', changeOrigin: true },
        '/cart': { target: 'http://127.0.0.1', changeOrigin: true },
        '/clientarea/': { target: 'http://127.0.0.1', changeOrigin: true },
        '/plugins': { target: 'http://127.0.0.1', changeOrigin: true },
        '/plugin/': { target: 'http://127.0.0.1', changeOrigin: true },
        '/home.htm': { target: 'http://127.0.0.1', changeOrigin: true },
        '/heziplus/maintenance-status': { target: 'http://127.0.0.1', changeOrigin: true },
        '^/product(?:detail)?\\.htm(?:\\?|$)': { target: 'http://127.0.0.1', changeOrigin: true },
        '/console': {
          target: 'http://127.0.0.1',
          changeOrigin: true,
          secure: false,
        },
        '/storage': {
          target: 'http://127.0.0.1',
          changeOrigin: true,
        },
        '/upload': {
          target: 'http://127.0.0.1',
          changeOrigin: true,
        },
      },
      hmr: {
        overlay: false,
      },
    },
  }
})
