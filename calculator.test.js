import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

const html = readFileSync(new URL('./calculator.html', import.meta.url), 'utf8')
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1]
const perPiece = 'Net volume per piece (before allowance)'

test('calculator shows unrounded net litres per piece separately from the batch', () => {
  const element = () => ({
    children: [],
    textContent: '',
    append(child) { this.children.push(child) },
    replaceChildren() { this.children.length = 0 },
  })
  const defaults = [200, 100, 1, 1, 0]
  const inputs = defaults.map(valueAsNumber => ({ valueAsNumber }))
  const elements = Object.fromEntries(['dl', 'pre', 'form', '#caption', '#result']
    .map(name => [name, element()]))
  const setValues = values => values.forEach((value, i) => { inputs[i].valueAsNumber = value })
  const row = label => elements.dl.children
    .find(({ children }) => children[0].textContent === label)?.children[1].textContent
  let nextFrame
  runInNewContext(script, {
    document: {
      querySelector: name => elements[name],
      querySelectorAll: () => inputs,
      createElement: element,
    },
    requestAnimationFrame: callback => { nextFrame = callback },
  })

  setValues([200, 100, 1, 2, 10])
  elements.form.oninput()
  assert.equal(row(perPiece), '23.56 L')
  assert.equal(elements['#result'].textContent, '51.84 L')

  setValues([200, 100, 0.0002121, 2, 0])
  elements.form.oninput()
  assert.equal(row('Net volume'), '0.0000100 m³')
  assert.equal(row(perPiece), '0.00 L')

  setValues([200, 200, 1, 2, 10])
  elements.form.oninput()
  assert.equal(elements['#caption'].textContent, 'Check your inputs')
  assert.equal(row(perPiece), undefined)

  elements.form.onreset()
  setValues(defaults)
  nextFrame()
  assert.equal(row(perPiece), '23.56 L')
  assert.equal(elements['#result'].textContent, '23.56 L')
})
