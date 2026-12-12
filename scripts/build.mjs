import esbuild from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'

const watch = process.argv.includes('--watch')
const root = path.resolve(import.meta.dirname, '..')
const outDir = path.join(root, 'dist')

const codeOptions = {
  entryPoints: [path.join(root, 'src/code.ts')],
  bundle: true,
  outfile: path.join(outDir, 'code.js'),
  target: 'es2017',
  logLevel: 'info',
}

/** Figma loads the UI as a single HTML string, so JS and CSS are inlined into dist/ui.html. */
const inlineHtmlPlugin = {
  name: 'inline-html',
  setup(build) {
    build.onEnd((result) => {
      if (result.errors.length > 0) return
      const js = fs.readFileSync(path.join(outDir, 'ui.js'), 'utf8').replaceAll('</script>', '<\\/script>')
      const css = fs.readFileSync(path.join(root, 'src/ui/style.css'), 'utf8')
      const template = fs.readFileSync(path.join(root, 'src/ui/ui.html'), 'utf8')
      const html = template.replace('/*__CSS__*/', () => css).replace('/*__JS__*/', () => js)
      fs.writeFileSync(path.join(outDir, 'ui.html'), html)
      console.log('dist/ui.html written')
    })
  },
}

const uiOptions = {
  entryPoints: [path.join(root, 'src/ui/main.ts')],
  bundle: true,
  outfile: path.join(outDir, 'ui.js'),
  target: 'es2017',
  logLevel: 'info',
  plugins: [inlineHtmlPlugin],
}

if (watch) {
  const codeCtx = await esbuild.context(codeOptions)
  const uiCtx = await esbuild.context(uiOptions)
  await Promise.all([codeCtx.watch(), uiCtx.watch()])
  console.log('watching…')
} else {
  await esbuild.build(codeOptions)
  await esbuild.build(uiOptions)
}
