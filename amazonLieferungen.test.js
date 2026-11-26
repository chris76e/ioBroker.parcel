'use strict';
// @ts-nocheck

const { expect } = require('chai');
const { JSDOM } = require('jsdom');
const { amazonLieferungen } = require('./lib/chris76e');

const karte = (html) => new JSDOM(`<div class="order-card js-order-card">${html}</div>`).window.document.querySelector('.order-card');
const lieferung = (sid, titel) => `
  <div class="delivery-box">
    <div class="yohtmlc-item"><a class="a-link-normal" href="/dp/X${sid}">${titel}</a></div>
    <span class="track-package-button"><span class="a-button-inner"><a href="/progress-tracker/package?orderId=302-0000000-0000000&shipmentId=${sid}&packageIndex=0">Lieferung verfolgen</a></span></span>
  </div>`;

describe('Amazon: Lieferungen je Bestellung (Fork chris76e)', () => {
  it('eine Lieferung: wie bisher, Name der Bestellung', () => {
    const r = amazonLieferungen(karte(lieferung('SHIP1', 'Türstopper')), 'Bestellname');
    expect(r).to.deep.equal([
      {
        desc: 'Bestellname',
        url: '/progress-tracker/package?orderId=302-0000000-0000000&shipmentId=SHIP1&packageIndex=0',
        lieferungen: 1,
        artikel: ['Türstopper'],
      },
    ]);
  });
  it('geteilte Bestellung (echter Fall 26.11.2026): beide Lieferungen mit eigenem Artikelnamen', () => {
    const r = amazonLieferungen(karte(lieferung('SHIP1', 'Gvolatee Türstopper') + lieferung('SHIP2', 'ZOMAKE Schuhlöffel')), 'Gvolatee Türstopper');
    expect(r.map((l) => [l.desc, l.lieferungen])).to.deep.equal([
      ['Gvolatee Türstopper', 2],
      ['ZOMAKE Schuhlöffel', 2],
    ]);
    expect(r[1].url).to.contain('shipmentId=SHIP2');
  });
  it('gleicher Link doppelt (Knopf + Text) zählt nur einmal', () => {
    const html = lieferung('SHIP1', 'A') + '<div class="a-button-inner"><a href="/progress-tracker/package?orderId=1&shipmentId=SHIP1">Lieferung verfolgen</a></div>';
    expect(amazonLieferungen(karte(html), 'A')).to.have.length(1);
  });
  it('ohne track-package-button: Text-Links, bisheriger (letzter) zuerst', () => {
    const html =
      '<div class="a-button-inner"><a href="/pt?orderId=1&shipmentId=A">Lieferung verfolgen</a></div>' +
      '<div class="a-button-inner"><a href="/pt?orderId=1&shipmentId=B">Lieferung verfolgen</a></div>';
    expect(amazonLieferungen(karte(html), 'X').map((l) => l.url)).to.deep.equal(['/pt?orderId=1&shipmentId=B', '/pt?orderId=1&shipmentId=A']);
  });
  it('ohne Artikelnamen je Lieferung: Name der Bestellung', () => {
    const html =
      '<span class="track-package-button"><a href="/pt?shipmentId=A">x</a></span><span class="track-package-button"><a href="/pt?shipmentId=B">x</a></span>';
    expect(amazonLieferungen(karte(html), 'Best').map((l) => l.desc)).to.deep.equal(['Best', 'Best']);
  });
  it('mehrere Artikel in einer Lieferung: alle Namen, ohne Doppelte (Bild- und Textlink)', () => {
    const box = (sid, titel) => `
      <div class="delivery-box">
        ${titel.map((t) => `<div class="yohtmlc-item"><a class="a-link-normal" href="/dp/${t}"><img></a><a class="a-link-normal" href="/dp/${t}">${t}</a></div>`).join('')}
        <span class="track-package-button"><a href="/pt?orderId=1&shipmentId=${sid}">Lieferung verfolgen</a></span>
      </div>`;
    const r = amazonLieferungen(karte(box('A', ['T-Shirt']) + box('B', ['Schuhlöffel', 'Türstopper'])), 'X');
    expect(r.map((l) => l.artikel)).to.deep.equal([['T-Shirt'], ['Schuhlöffel', 'Türstopper']]);
    const eine = amazonLieferungen(karte(box('A', ['Eins', 'Zwei'])), 'Eins');
    expect(eine[0].artikel).to.deep.equal(['Eins', 'Zwei']);
  });
  it('keine Links: leer', () => {
    expect(amazonLieferungen(karte('<div>nichts</div>'), 'X')).to.deep.equal([]);
  });
});
