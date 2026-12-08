// Lists every piece of the app's own text that can be translated: the English passed to
// t()/tn(), the values of labels()/choices(), and form validation messages.
//
// The list is the "app text" catalogue the admin translates (Languages > App text). Run it
// after adding or changing text, then commit the backend file it writes:
//
//   npm run i18n:keys                       writes ../3DG_ADMIN_BE/src/modules/apptexts/student-keys.json
//   npm run i18n:keys -- path/to/keys.json  writes somewhere else
import process from 'node:process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseSync, traverse } from '@babel/core'

const APP = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const OUT = resolve(
  process.argv[2] ??
    join(APP, '..', '3DG_ADMIN_BE', 'src', 'modules', 'apptexts', 'student-keys.json'),
)

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  )

/** Where a text is used, for grouping in the admin: the feature folder, or "general". */
const areaOf = (file) => {
  const parts = relative(join(APP, 'src'), file).split(sep)
  return parts[0] === 'features' ? parts[1] : 'general'
}

const keys = new Map()
const add = (key, file) => {
  if (typeof key !== 'string' || !/[A-Za-z]{2,}/.test(key)) return
  if (!keys.has(key)) keys.set(key, areaOf(file))
}

const ZOD = new Set(['min', 'max', 'email', 'regex', 'refine', 'length', 'url', 'nonempty'])
const str = (n) =>
  n?.type === 'StringLiteral'
    ? n.value
    : n?.type === 'TemplateLiteral' && !n.expressions.length
      ? n.quasis[0].value.cooked
      : null

const files = walk(join(APP, 'src')).filter(
  (f) =>
    /\.jsx?$/.test(f) &&
    !/\.test\./.test(f) &&
    !/[\\/](components[\\/]ui|test)[\\/]/.test(f) &&
    !/[\\/]i18n[\\/]index\.js$/.test(f),
)

for (const file of files) {
  const ast = parseSync(readFileSync(file, 'utf8'), {
    filename: file,
    babelrc: false,
    configFile: false,
    sourceType: 'module',
    parserOpts: { plugins: ['jsx'] },
  })
  traverse(ast, {
    CallExpression(p) {
      const { callee, arguments: args } = p.node
      if (callee.type === 'Identifier' && callee.name === 't') add(str(args[0]), file)
      if (callee.type === 'Identifier' && callee.name === 'tn') {
        add(str(args[1]), file)
        add(str(args[2]), file)
      }
      if (callee.type === 'Identifier' && (callee.name === 'labels' || callee.name === 'choices')) {
        p.traverse({
          StringLiteral(s) {
            // Values only; keys and machine values (paid, in_progress) are not text.
            if (
              s.parent.type === 'ObjectProperty' &&
              s.parent.value === s.node &&
              !/^[a-z0-9_]+$/.test(s.node.value)
            )
              add(s.node.value, file)
          },
        })
      }
      if (callee.type === 'MemberExpression' && ZOD.has(callee.property.name)) {
        for (const a of args) {
          add(str(a), file)
          if (a.type === 'ObjectExpression')
            for (const prop of a.properties)
              if (prop.key?.name === 'message') add(str(prop.value), file)
        }
      }
    },
    ObjectProperty(p) {
      // { message: 'Passwords do not match' } in zod refinements
      if (p.node.key.name === 'message') add(str(p.node.value), file)
    },
  })
}

const list = [...keys.entries()]
  .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
  .map(([key, area]) => ({ key, area }))

const before = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')).map((k) => k.key) : []
const now = new Set(list.map((k) => k.key))
const added = list.filter((k) => !before.includes(k.key)).length
const removed = before.filter((k) => !now.has(k)).length

writeFileSync(OUT, JSON.stringify(list, null, 1) + '\n')
console.log(`${list.length} texts (${added} new, ${removed} removed) -> ${OUT}`)
