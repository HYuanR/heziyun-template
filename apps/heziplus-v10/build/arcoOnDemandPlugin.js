import { ArcoResolver } from 'unplugin-vue-components/resolvers'

export function arcoOnDemandPlugin() {
  const resolver = ArcoResolver()

  return {
    name: 'heziplus-arco-on-demand',
    enforce: 'post',

    transform(code, id) {
      if (id.includes('node_modules') || !/\.(?:vue|[cm]?js)(?:$|\?)/.test(id) ||
          !code.includes('@arco-design/web-vue')) return null

      const styles = new Set()
      // Explicit imports also need styles, including programmatic dialogs and messages.
      for (const statement of this.parse(code).body) {
        if (statement.type !== 'ImportDeclaration' || statement.source.value !== '@arco-design/web-vue') continue
        for (const specifier of statement.specifiers) {
          if (specifier.type !== 'ImportSpecifier') continue
          const style = resolver.resolve('A' + specifier.imported.name)?.sideEffects
          if (typeof style === 'string' && !code.includes(style)) styles.add(style)
        }
      }
      if (styles.size === 0) return null
      return {
        code: code + '\n' + [...styles].map(style => `import ${JSON.stringify(style)};`).join('\n'),
        map: null,
      }
    },
  }
}
