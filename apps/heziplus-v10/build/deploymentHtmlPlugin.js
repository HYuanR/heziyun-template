import { readFileSync, readdirSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { injectThemeBootstrap } from '../src/theme/bootstrap.js'
import { injectMaintenanceMonitor } from './themeHtmlPlugin.js'

const ASSET_TAG_PATTERN = /<script\b(?=[^>]*\btype=["']module["'])(?=[^>]*\bsrc=)[^>]*>\s*<\/script>|<link\b(?=[^>]*\brel=["'](?:modulepreload|stylesheet)["'])[^>]*>/g
const ASSET_LINE_PATTERN = new RegExp(`^(\\s*)(${ASSET_TAG_PATTERN.source})\\s*$`)
const ASSET_LINK_PATTERN = /<link\b(?=[^>]*\brel=["'](?:modulepreload|stylesheet)["'])[^>]*\bhref=["']([^"']+)["'][^>]*>/

function collectFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)

    return entry.isDirectory() ? collectFiles(path) : [path]
  })
}

function extractAssetTags(html, fileName) {
  const tags = html.match(ASSET_TAG_PATTERN) || []

  if (!tags.some((tag) => tag.startsWith('<script'))) {
    throw new Error(`No generated module entry script found in ${fileName}`)
  }

  return tags
}

function getAssetHref(tag) {
  return tag.match(ASSET_LINK_PATTERN)?.[1] ?? null
}

function deduplicateAssetLinks(assetGroups, inheritedAssets = new Set()) {
  const seenAssets = new Set(inheritedAssets)

  return assetGroups.map((group) => group.filter((tag) => {
    const href = getAssetHref(tag)

    if (!href) return true
    if (seenAssets.has(href)) return false

    seenAssets.add(href)
    return true
  }))
}

function replaceAssetGroups(template, assetGroups, fileName) {
  const lineEnding = template.includes('\r\n') ? '\r\n' : '\n'
  const lines = template.split(/\r?\n/)
  const result = []
  let assetGroupIndex = 0

  for (let lineIndex = 0; lineIndex < lines.length;) {
    const firstMatch = lines[lineIndex].match(ASSET_LINE_PATTERN)

    if (!firstMatch) {
      result.push(lines[lineIndex])
      lineIndex += 1
      continue
    }

    const oldGroup = []
    while (lineIndex < lines.length) {
      const match = lines[lineIndex].match(ASSET_LINE_PATTERN)
      if (!match) break

      oldGroup.push({ indent: match[1], tag: match[2] })
      lineIndex += 1
    }

    const newGroup = assetGroups[assetGroupIndex]
    if (!newGroup) {
      throw new Error(`Unexpected JS/CSS tag group in deployment template ${fileName}`)
    }

    newGroup.forEach((tag, tagIndex) => {
      const indent = oldGroup[tagIndex]?.indent ?? oldGroup[0].indent
      result.push(`${indent}${tag}`)
    })
    assetGroupIndex += 1
  }

  if (assetGroupIndex !== assetGroups.length) {
    throw new Error(`Missing JS/CSS tag group in deployment template ${fileName}`)
  }

  return result.join(lineEnding)
}

export function deploymentHtmlPlugin() {
  const projectRoot = resolve(import.meta.dirname, '..')
  const templateDirectory = join(projectRoot, '打包后文件夹', 'HeziPlus')
  const controllerDirectory = join(projectRoot, 'controller')

  return {
    name: 'heziplus-deployment-html',
    apply: 'build',
    enforce: 'post',

    generateBundle(_options, bundle) {
      const generatedTags = new Map()

      for (const [fileName, item] of Object.entries(bundle)) {
        if (fileName.endsWith('.html') && item.type === 'asset') {
          generatedTags.set(fileName, extractAssetTags(String(item.source), fileName))
        }
      }

      const templateFiles = readdirSync(templateDirectory)
        .filter((fileName) => fileName.endsWith('.html'))
      const missingTemplates = [...generatedTags.keys()]
        // This document runs only the server-owned module inside the native shell.
        .filter((fileName) => fileName !== 'product-module.html' && !templateFiles.includes(fileName))

      if (missingTemplates.length > 0) {
        throw new Error(`Missing deployment templates: ${missingTemplates.join(', ')}`)
      }

      const headerAssets = new Set(
        generatedTags.get('header.html')
          .map(getAssetHref)
          .filter(Boolean),
      )

      for (const fileName of templateFiles) {
        const template = readFileSync(join(templateDirectory, fileName), 'utf8')
        let assetGroups

        if (fileName === 'new_Smell.html') {
          assetGroups = [
            generatedTags.get('header.html'),
            generatedTags.get(fileName),
          ]
        } else if (fileName === 'header2.html') {
          assetGroups = [generatedTags.get('header.html')]
        } else if (fileName === 'footer2.html') {
          assetGroups = [generatedTags.get('footer.html')]
        } else {
          assetGroups = [generatedTags.get(fileName)]
        }

        if (assetGroups.some((group) => !group)) {
          throw new Error(`No generated assets are available for ${fileName}`)
        }

        const includesHeaderTemplate = ![
          'header.html',
          'header2.html',
          'new_Smell.html',
          'goods_iframe.html',
          'clientarea.html',
        ].includes(fileName)

        assetGroups = deduplicateAssetLinks(
          assetGroups,
          includesHeaderTemplate ? headerAssets : new Set(),
        )

        if (fileName === 'index.html' || fileName === 'clientarea.html') {
          // ThinkPHP versions script src attributes. Shared chunks can also import
          // an entry, so use the same URL to keep Vue from mounting twice.
          assetGroups = assetGroups.map(group => group.map(tag => {
            if (!tag.startsWith('<script')) return tag
            const src = tag.match(/\bsrc=(["'])([^"']+)\1/)?.[2]
            if (!src) throw new Error(`Missing module entry URL in ${fileName}`)
            return `<script type="module">import ${JSON.stringify(src)};</script>`
          }))
        }

        const source = injectMaintenanceMonitor(injectThemeBootstrap(replaceAssetGroups(template, assetGroups, fileName)))
        const existingItem = bundle[fileName]

        if (existingItem?.type === 'asset') {
          existingItem.source = source
        } else {
          this.emitFile({ type: 'asset', fileName, source })
        }
      }

      this.emitFile({
        type: 'asset',
        fileName: 'theme.jpg',
        source: readFileSync(join(projectRoot, 'theme.jpg')),
      })

      for (const sourcePath of collectFiles(controllerDirectory)) {
        const fileName = ['controller', relative(controllerDirectory, sourcePath)]
          .join('/')
          .split(sep)
          .join('/')

        this.emitFile({
          type: 'asset',
          fileName,
          source: readFileSync(sourcePath),
        })
      }
    },
  }
}
