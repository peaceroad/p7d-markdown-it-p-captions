import assert from 'node:assert/strict'
import MarkdownIt from 'markdown-it'
import upstream from 'markdown-it-attrs'
import fork from '@peaceroad/markdown-it-attrs'
import captions from '../index.js'

const source = 'Figure. [Link][ref]{.red} {#cap .wide data-x=drop}\n\n[ref]: /url'
const plain = new MarkdownIt().use(captions, { wrapCaptionBody: true })
assert.match(plain.render(source), /\{#cap .wide data-x=drop\}<\/span>/)

for (const attrs of [upstream, fork]) {
  for (const filter of [
    {},
    { allowedAttributes: ['id'] },
    { allowedAttributeValues: ['red', 'wide'] },
    { allowedAttributes: ['title'] },
  ]) {
    const host = new MarkdownIt().use(attrs, filter)
    const baseline = host.parse(source, {})
    const expected = baseline[0]
    const link = baseline[1].children.find(t => t.type === 'link_open')
    assert.equal(expected.attrGet('id'), filter.allowedAttributeValues || filter.allowedAttributes?.[0] === 'title' ? null : 'cap')
    for (const first of [true, false]) {
      for (const wrapCaptionBody of [false, true]) {
        const md = new MarkdownIt()
        if (first) md.use(attrs, filter)
        md.use(captions, { wrapCaptionBody, autoLabelNumberSets: ['img'] })
        if (!first) md.use(attrs, filter)
        const tokens = md.parse(source, {})
        for (const name of ['id', 'data-x']) assert.equal(tokens[0].attrGet(name), expected.attrGet(name))
        assert.equal(tokens[0].attrGet('class'), [expected.attrGet('class'), 'caption-img'].filter(Boolean).join(' '))
        assert.deepEqual(tokens[1].children.find(t => t.type === 'link_open').attrs, link.attrs)
        const html = md.render(source + '\n\nFigure. Next\n{#second}')
        assert.doesNotMatch(html, /[{}]/)
        assert.match(html, /Figure 1<span/)
        assert.match(html, /Figure 2<span/)
        assert.equal(html.includes('caption-img-body'), wrapCaptionBody)
        assert.equal(html.match(/>Link</g)?.length, 1)
        assert.equal(md.renderInline(source), host.renderInline(source))
        assert.equal(md.render('Body {.one}\n{.two}'), host.render('Body {.one}\n{.two}'))
      }
    }
  }
}
console.log('Passed caption attribute tests.')
