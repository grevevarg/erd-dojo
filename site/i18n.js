/*
 * UI text in English and Swedish.
 * Values are strings or functions taking arguments. t(key, ...args) in app.js picks the right one.
 */
window.ERD_I18N = (function () {
  'use strict';

  const q = s => `"${s}"`;
  const showEn = ch => (ch === undefined ? 'the end of the code' : ch === '\n' ? 'the end of the line' : q(ch));
  const showSv = ch => (ch === undefined ? 'slutet av koden' : ch === '\n' ? 'slutet av raden' : q(ch));

  const en = {
    langName: 'English',
    help: 'How to play',
    rulesHead: 'Rules',
    wrap: 'Wrap',
    wrapTitle: 'Wrap long lines',
    check: 'Check',
    template: 'Add template',
    copyD2: 'Copy full D2',
    solution: 'Solution',
    reset: 'Reset',
    placeAll: 'Place all',
    fit: 'Fit',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    resizePanel: 'Drag to resize the panel',
    levels: 'Levels',
    tablesLabel: 'Tables',
    cols: n => `${n} cols`,
    allPlaced: 'All tables are placed. Drag one back here to remove it.',
    levelTag: (id, diff) => `Level ${id} · ${diff}`,
    levelTitle: (id, title, solved) => `Level ${id}: ${title}${solved ? ' (solved)' : ''}`,
    hidden: (n, tables) => `${n} line${n > 1 ? 's' : ''} not shown. Place ${tables} on the canvas.`,
    line: n => `Line ${n}`,
    insertShape: (s, words) => `Add ${s} (${words})`,
    shapeWords: { 'cf-one': 'zero or one', 'cf-one-required': 'exactly one', 'cf-many': 'zero or more', 'cf-many-required': 'one or more' },
    copiedD2: 'Full D2 copied',
    copiedSolution: 'Solution copied',
    confirmLoad: 'Replace your code with the solution?',
    confirmReset: 'Reset this level? Your code and table positions will be cleared.',
    solutionNote: 'Any arrow direction and label is fine. What matters is that each symbol is next to the right table.',
    loadSolution: 'Put in editor',
    copy: 'Copy',
    close: 'Close',
    d2Level: (id, title) => `# Level ${id}: ${title}`,
    d2Connections: '# Connections',

    // checking
    fixFirst: 'Fix the errors in the editor first.',
    writeOne: 'Write at least one connection first.',
    correct: 'Correct.',
    missingTag: 'Missing',
    missing: n => `${n} relationship${n > 1 ? 's are' : ' is'} not drawn yet. Every foreign key is one relationship.`,
    complete: n => `<strong>Level complete!</strong> All ${n} relationships are correct.`,
    next: title => `Next: ${title} →`,
    lastLevel: ' That was the last level. Well done!',
    score: (ok, total) => `${ok} of ${total} relationships correct.`,
    alreadyDrawn: line => `This relationship is already on line ${line}.`,
    noSelf: t => `${t} does not link to itself in this level.`,
    noRel: (a, b) => `${a} and ${b} are not linked in this level.`,
    wrongCols: (child, fk, parent, pk) => `Wrong columns. ${child} links to ${parent} with ${child}.${fk}, which points to ${parent}.${pk}.`,
    colsNoMatch: (a, b) => `These columns don't match any link between ${a} and ${b}. Connect a foreign key (FK) to the key it points to.`,
    selfNeedsCols: t => `${t} links to itself, so write the columns on both ends (${t}.column -> ${t}.column). Then it is clear which end is which.`,
    parallelNeedsCols: (a, b) => `${a} and ${b} are linked more than once. Write the columns (table.column) so it is clear which link this is.`,
    swapped: 'The two symbols are swapped. Remember: a symbol counts the table it is <em>next to</em>.',
    noMarker: where => `The <b>${where}</b> end has no symbol. It needs a crow's foot shape (cf-one, cf-one-required, cf-many or cf-many-required).`,
    plainArrow: (where, s) => `The <b>${where}</b> end has a plain “${s}” arrow. It needs a crow's foot shape (cf-one, cf-one-required, cf-many or cf-many-required).`,
    wrongMarker: (where, words, question) => `The symbol at the <b>${where}</b> end (${words}) is wrong. ${question}? Can it be zero?`,
    defaultQ: (otherOne, here) => `For one ${otherOne}, how many rows in ${here} can there be`,
    unknownTable: t => `There is no table called "${t}".`,
    unknownCol: (t, c) => `Table "${t}" has no column "${c}".`,
    didYouMean: s => ` Did you mean "${s}"?`,

    // parser
    d2: {
      unclosedQuote: () => 'A quote is opened but never closed.',
      nameAfterDot: () => 'Write a name after the ".".',
      tooManyParts: p => `"${p}" has too many parts. Write table or table.column.`,
      unknownShape: (v, list) => `"${v}" is not a known arrowhead shape. The crow's foot shapes are: ${list}.`,
      labelNotShape: (k, v) => `"${k}: ${v}" sets the label, not the shape. Write ${k}.shape: ${v}`,
      shapeOnConn: () => '"shape" is for tables, not lines. Did you mean source-arrowhead.shape?',
      unknownProp: k => `"${k}" is not a property a line can have.`,
      missingClose: () => 'This "{" is never closed. Add a "}".',
      unexpectedInBlock: ch => `Did not expect ${showEn(ch)} inside { }.`,
      expectedColon: k => `Add a ":" after "${k}".`,
      colonBeforeBrace: () => 'Add a ":" before the "{".',
      strayBrace: () => 'This "}" has no "{" to close.',
      unexpected: ch => `Did not expect ${showEn(ch)} here.`,
      notConnection: a => `"${a}" is not a connection. The tables already exist. Only write connections here, like a -> b`,
      expectedOpAfter: a => `Write ->, <-, <-> or -- after "${a}".`,
      tableAfterOp: o => `Write a table name after "${o}".`,
      chained: () => 'Write one connection per line. a -> b -> c does not work here.',
      tableAfterParen: () => 'Write a table name after "(".',
      expectedOp: () => 'Write ->, <-, <-> or --.',
      expectedCloseParen: () => 'Add a ")".',
      expectedIndex: () => 'Add an [index] after ")", like (a -> b)[0].',
      expectedNumber: () => 'Write a number inside [ ].',
      expectedCloseBracket: () => 'Add a "]".',
      noRef: (c, idx) => `There is no connection ${c} with index [${idx}] above this line.`,
      propAfterDot: () => 'Write a property name after the ".".',
    },
  };

  en.helpHtml = `
    <h2>How it works</h2>
    <ol class="steps">
      <li>Read the <strong>rules</strong> for the level.</li>
      <li><strong>Drag the tables</strong> from the top bar onto the canvas, or just click one. Drag a table back up to remove it.</li>
      <li><strong>Write the lines in D2 code.</strong> The canvas draws them while you type. Click a table or column on the canvas to add its name to the code.</li>
      <li>Press <strong>Check</strong> (<kbd>Ctrl</kbd>+<kbd>Enter</kbd>).</li>
    </ol>

    <h2>Reading the symbols</h2>
    <p>Each end of a line has two symbols. The one <em>closest to the table</em> is the <strong>most</strong>: a bar means one, a crow's foot means many. The one <em>further out</em> is the <strong>least</strong>: a circle means zero, a bar means one.</p>
    <table class="legend">
      <thead><tr><th>Symbol</th><th>D2 shape</th><th>Meaning</th></tr></thead>
      <tbody>
        <tr><td><svg class="legend-svg" data-legend="cf-one" viewBox="-8 0 98 24"></svg></td><td><code>cf-one</code></td><td>zero or one</td></tr>
        <tr><td><svg class="legend-svg" data-legend="cf-one-required" viewBox="-8 0 98 24"></svg></td><td><code>cf-one-required</code></td><td>exactly one</td></tr>
        <tr><td><svg class="legend-svg" data-legend="cf-many" viewBox="-8 0 98 24"></svg></td><td><code>cf-many</code></td><td>zero or more</td></tr>
        <tr><td><svg class="legend-svg" data-legend="cf-many-required" viewBox="-8 0 98 24"></svg></td><td><code>cf-many-required</code></td><td>one or more</td></tr>
      </tbody>
    </table>
    <p><strong>Which end gets which symbol?</strong> A symbol counts the table it is next to. To pick the symbol next to table <em>A</em>, ask: <em>“For one row of B, how many rows of A can there be? Can it be zero?”</em></p>
    <p>Example: <em>each book has exactly one publisher. A publisher can have many books, or none.</em></p>
    <pre class="code-sample">books.publisher_id -> publishers.id: published by {
  source-arrowhead.shape: cf-many          # next to books
  target-arrowhead.shape: cf-one-required  # next to publishers
}</pre>

    <h2>D2 code you can use</h2>
    <ul class="syntax">
      <li><code>a -> b</code> or <code>a.column -> b.column</code>. The arrow direction does not matter. Only which symbol is next to which table. <code>source-arrowhead</code> is the left table (a), <code>target-arrowhead</code> is the right table (b).</li>
      <li>A label after the colon (optional): <code>a -> b: places {…}</code></li>
      <li>All on one line: <code>a -> b: {source-arrowhead.shape: cf-one; target-arrowhead.shape: cf-many}</code></li>
      <li>Nested: <code>source-arrowhead: {shape: cf-one}</code></li>
      <li>Change a line later: <code>(a -> b)[0].target-arrowhead.shape: cf-many</code></li>
      <li>Lines that start with <code>#</code> are comments.</li>
    </ul>
    <p class="muted">The tables are already made for you. <strong>Copy full D2</strong> gives you the whole diagram (tables and your lines). You can draw it with the <code>d2</code> program or at <a href="https://play.d2lang.com" target="_blank" rel="noopener">play.d2lang.com</a>.</p>`;

  const sv = {
    langName: 'Svenska',
    help: 'Så funkar det',
    rulesHead: 'Regler',
    wrap: 'Radbryt',
    wrapTitle: 'Bryt långa rader',
    check: 'Rätta',
    template: 'Infoga mall',
    copyD2: 'Kopiera hela D2',
    solution: 'Lösning',
    reset: 'Börja om',
    placeAll: 'Placera alla',
    fit: 'Anpassa',
    zoomIn: 'Zooma in',
    zoomOut: 'Zooma ut',
    resizePanel: 'Dra för att ändra panelens bredd',
    levels: 'Nivåer',
    tablesLabel: 'Tabeller',
    cols: n => `${n} kol.`,
    allPlaced: 'Alla tabeller är utplacerade. Dra tillbaka en hit för att ta bort den.',
    levelTag: (id, diff) => `Nivå ${id} · ${diff}`,
    levelTitle: (id, title, solved) => `Nivå ${id}: ${title}${solved ? ' (klar)' : ''}`,
    hidden: (n, tables) => `${n} ${n > 1 ? 'linjer visas' : 'linje visas'} inte. Placera ${tables} på ytan.`,
    line: n => `Rad ${n}`,
    insertShape: (s, words) => `Infoga ${s} (${words})`,
    shapeWords: { 'cf-one': 'noll eller en', 'cf-one-required': 'exakt en', 'cf-many': 'noll eller flera', 'cf-many-required': 'en eller flera' },
    copiedD2: 'Hela D2-koden kopierad',
    copiedSolution: 'Lösningen kopierad',
    confirmLoad: 'Ersätta din kod med lösningen?',
    confirmReset: 'Börja om på nivån? Din kod och tabellernas placering rensas.',
    solutionNote: 'Pilens riktning och etiketten spelar ingen roll. Det viktiga är att varje symbol sitter vid rätt tabell.',
    loadSolution: 'Lägg in i editorn',
    copy: 'Kopiera',
    close: 'Stäng',
    d2Level: (id, title) => `# Nivå ${id}: ${title}`,
    d2Connections: '# Kopplingar',

    fixFirst: 'Rätta felen i editorn först.',
    writeOne: 'Skriv minst en koppling först.',
    correct: 'Rätt.',
    missingTag: 'Saknas',
    missing: n => `${n} ${n > 1 ? 'relationer är' : 'relation är'} inte ritade än. Varje främmande nyckel är en relation.`,
    complete: n => `<strong>Nivån klar!</strong> Alla ${n} relationer är rätt.`,
    next: title => `Nästa: ${title} →`,
    lastLevel: ' Det var sista nivån. Bra jobbat!',
    score: (ok, total) => `${ok} av ${total} relationer rätt.`,
    alreadyDrawn: line => `Den här relationen finns redan på rad ${line}.`,
    noSelf: t => `${t} är inte kopplad till sig själv på den här nivån.`,
    noRel: (a, b) => `${a} och ${b} är inte kopplade på den här nivån.`,
    wrongCols: (child, fk, parent, pk) => `Fel kolumner. ${child} kopplas till ${parent} med ${child}.${fk}, som pekar på ${parent}.${pk}.`,
    colsNoMatch: (a, b) => `De här kolumnerna matchar ingen koppling mellan ${a} och ${b}. Koppla en främmande nyckel (FK) till nyckeln den pekar på.`,
    selfNeedsCols: t => `${t} är kopplad till sig själv, så skriv kolumnerna i båda ändar (${t}.kolumn -> ${t}.kolumn). Då syns det vilken ände som är vilken.`,
    parallelNeedsCols: (a, b) => `${a} och ${b} är kopplade mer än en gång. Skriv kolumnerna (tabell.kolumn) så att det syns vilken koppling det här är.`,
    swapped: 'De två symbolerna har bytt plats. Kom ihåg: en symbol räknar tabellen den sitter <em>bredvid</em>.',
    noMarker: where => `Änden vid <b>${where}</b> har ingen symbol. Den behöver en kråkfot-form (cf-one, cf-one-required, cf-many eller cf-many-required).`,
    plainArrow: (where, s) => `Änden vid <b>${where}</b> har en vanlig ”${s}”-pil. Den behöver en kråkfot-form (cf-one, cf-one-required, cf-many eller cf-many-required).`,
    wrongMarker: (where, words, question) => `Symbolen vid <b>${where}</b> (${words}) är fel. ${question}? Får det vara noll?`,
    defaultQ: (otherOne, here) => `För ${otherOne}, hur många rader i ${here} kan det finnas`,
    unknownTable: t => `Det finns ingen tabell som heter "${t}".`,
    unknownCol: (t, c) => `Tabellen "${t}" har ingen kolumn "${c}".`,
    didYouMean: s => ` Menade du "${s}"?`,

    d2: {
      unclosedQuote: () => 'Ett citattecken öppnas men stängs aldrig.',
      nameAfterDot: () => 'Skriv ett namn efter ".".',
      tooManyParts: p => `"${p}" har för många delar. Skriv tabell eller tabell.kolumn.`,
      unknownShape: (v, list) => `"${v}" är ingen känd pilform. Kråkfot-formerna är: ${list}.`,
      labelNotShape: (k, v) => `"${k}: ${v}" sätter etiketten, inte formen. Skriv ${k}.shape: ${v}`,
      shapeOnConn: () => '"shape" är för tabeller, inte linjer. Menade du source-arrowhead.shape?',
      unknownProp: k => `"${k}" är ingen egenskap som en linje kan ha.`,
      missingClose: () => 'Den här "{" stängs aldrig. Lägg till en "}".',
      unexpectedInBlock: ch => `Väntade mig inte ${showSv(ch)} inuti { }.`,
      expectedColon: k => `Lägg till ":" efter "${k}".`,
      colonBeforeBrace: () => 'Lägg till ":" före "{".',
      strayBrace: () => 'Den här "}" har ingen "{" att stänga.',
      unexpected: ch => `Väntade mig inte ${showSv(ch)} här.`,
      notConnection: a => `"${a}" är ingen koppling. Tabellerna finns redan. Skriv bara kopplingar här, som a -> b`,
      expectedOpAfter: a => `Skriv ->, <-, <-> eller -- efter "${a}".`,
      tableAfterOp: o => `Skriv ett tabellnamn efter "${o}".`,
      chained: () => 'Skriv en koppling per rad. a -> b -> c fungerar inte här.',
      tableAfterParen: () => 'Skriv ett tabellnamn efter "(".',
      expectedOp: () => 'Skriv ->, <-, <-> eller --.',
      expectedCloseParen: () => 'Lägg till ")".',
      expectedIndex: () => 'Lägg till ett [index] efter ")", som (a -> b)[0].',
      expectedNumber: () => 'Skriv ett tal inuti [ ].',
      expectedCloseBracket: () => 'Lägg till "]".',
      noRef: (c, idx) => `Det finns ingen koppling ${c} med index [${idx}] ovanför den här raden.`,
      propAfterDot: () => 'Skriv ett egenskapsnamn efter ".".',
    },
  };

  sv.helpHtml = `
    <h2>Så funkar det</h2>
    <ol class="steps">
      <li>Läs <strong>reglerna</strong> för nivån.</li>
      <li><strong>Dra tabellerna</strong> från listen upptill till ytan, eller klicka bara på en. Dra tillbaka en tabell för att ta bort den.</li>
      <li><strong>Skriv linjerna i D2-kod.</strong> Ytan ritar dem medan du skriver. Klicka på en tabell eller kolumn på ytan för att lägga till namnet i koden.</li>
      <li>Tryck på <strong>Rätta</strong> (<kbd>Ctrl</kbd>+<kbd>Enter</kbd>).</li>
    </ol>

    <h2>Så läser du symbolerna</h2>
    <p>Varje ände av en linje har två symboler. Den som sitter <em>närmast tabellen</em> är <strong>max</strong>: ett streck betyder en, en kråkfot betyder många. Den som sitter <em>längre ut</em> är <strong>minst</strong>: en cirkel betyder noll, ett streck betyder en.</p>
    <table class="legend">
      <thead><tr><th>Symbol</th><th>D2-form</th><th>Betydelse</th></tr></thead>
      <tbody>
        <tr><td><svg class="legend-svg" data-legend="cf-one" viewBox="-8 0 98 24"></svg></td><td><code>cf-one</code></td><td>noll eller en</td></tr>
        <tr><td><svg class="legend-svg" data-legend="cf-one-required" viewBox="-8 0 98 24"></svg></td><td><code>cf-one-required</code></td><td>exakt en</td></tr>
        <tr><td><svg class="legend-svg" data-legend="cf-many" viewBox="-8 0 98 24"></svg></td><td><code>cf-many</code></td><td>noll eller flera</td></tr>
        <tr><td><svg class="legend-svg" data-legend="cf-many-required" viewBox="-8 0 98 24"></svg></td><td><code>cf-many-required</code></td><td>en eller flera</td></tr>
      </tbody>
    </table>
    <p><strong>Vilken ände får vilken symbol?</strong> En symbol räknar tabellen den sitter bredvid. För att välja symbolen vid tabell <em>A</em>, fråga: <em>”För en rad i B, hur många rader i A kan det finnas? Får det vara noll?”</em></p>
    <p>Exempel: <em>varje bok har exakt ett förlag. Ett förlag kan ha många böcker, eller inga.</em></p>
    <pre class="code-sample">books.publisher_id -> publishers.id: ges ut av {
  source-arrowhead.shape: cf-many          # vid books
  target-arrowhead.shape: cf-one-required  # vid publishers
}</pre>

    <h2>D2-kod du kan använda</h2>
    <ul class="syntax">
      <li><code>a -> b</code> eller <code>a.kolumn -> b.kolumn</code>. Pilens riktning spelar ingen roll, bara vilken symbol som sitter vid vilken tabell. <code>source-arrowhead</code> är vänstra tabellen (a), <code>target-arrowhead</code> är högra tabellen (b).</li>
      <li>En etikett efter kolon (valfritt): <code>a -> b: platser {…}</code></li>
      <li>Allt på en rad: <code>a -> b: {source-arrowhead.shape: cf-one; target-arrowhead.shape: cf-many}</code></li>
      <li>Nästlat: <code>source-arrowhead: {shape: cf-one}</code></li>
      <li>Ändra en linje senare: <code>(a -> b)[0].target-arrowhead.shape: cf-many</code></li>
      <li>Rader som börjar med <code>#</code> är kommentarer.</li>
    </ul>
    <p class="muted">Tabellerna är redan gjorda åt dig. <strong>Kopiera hela D2</strong> ger dig hela diagrammet (tabeller och dina linjer). Du kan rita det med programmet <code>d2</code> eller på <a href="https://play.d2lang.com" target="_blank" rel="noopener">play.d2lang.com</a>.</p>`;

  return { en, sv };
})();
