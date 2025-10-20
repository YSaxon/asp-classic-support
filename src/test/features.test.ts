import * as assert from 'assert';
import { getAspFileExtensions, getAspFileGlobPattern } from '../fileAssociations';
import { getAspRegions } from '../region';
import { TextDocument, Range } from 'vscode';
import { AspRegion } from '../types';
import * as PATTERNS from '../patterns';

function mockDocument(text: string, languageId = 'asp'): TextDocument {
  return {
    getText: () => text,
    languageId,
    lineCount: text.split(/\r?\n/).length,
    lineAt: (line: number) => ({
      text: text.split(/\r?\n/)[line],
      lineNumber: line,
      range: new Range(line, 0, line, text.split(/\r?\n/)[line].length),
      isEmptyOrWhitespace: !text.split(/\r?\n/)[line].trim(),
      firstNonWhitespaceCharacterIndex: text.split(/\r?\n/)[line].search(/\S/)
    }),
    positionAt: (offset: number) => {
      const lines = text.slice(0, offset).split(/\r?\n/);
      const line = lines.length - 1;
      const character = lines[lines.length - 1].length;
      return { line, character } as any;
    },
    fileName: 'test.asp',
    uri: { fsPath: 'test.asp' } as any,
  } as TextDocument;
}

describe('File Associations', () => {
  it('should include custom extensions from files.associations', () => {
    // Simulate VS Code config
    (require('vscode').workspace.getConfiguration as any) = () => ({
      get: () => ({ '*.pay': 'asp', '*.custom': 'asp' })
    });
    const exts = getAspFileExtensions();
    assert.ok(exts.includes('.pay'));
    assert.ok(exts.includes('.custom'));
    assert.ok(exts.includes('.asp'));
    const glob = getAspFileGlobPattern();
    assert.ok(glob.includes('pay'));
    assert.ok(glob.includes('custom'));
  });
});

describe('Region Detection', () => {
  it('should detect <% %> and <script runat="server"> regions', () => {
    const doc = mockDocument(`Hello\n<%\nDim x\n%>\n<script runat="server" language="javascript">\nfunction foo() {}\n</script>\nEnd`);
    const regions = getAspRegions(doc);
    assert.ok(regions.length >= 2);
    assert.ok(regions.some(r => r.language === 'javascript'));
    assert.ok(regions.some(r => !r.language || r.language === 'vbscript'));
  });
});

describe('JavaScript Symbol Parsing', () => {
  it('should parse JS functions and variables', () => {
    const jsCode = `function myFunc(a, b) { }\nvar x = 1;\nlet y;\nconst z = 2;`;
    let fnMatch = PATTERNS.JS_FUNCTION.exec(jsCode);
    assert.ok(fnMatch);
    assert.strictEqual(fnMatch[2], 'myFunc');
    assert.strictEqual(fnMatch[3], 'a, b');
    let varMatch;
    let foundVars = [];
    while ((varMatch = PATTERNS.JS_VARIABLE.exec(jsCode)) !== null) {
      foundVars.push(varMatch[2]);
    }
    assert.deepStrictEqual(foundVars.sort(), ['x', 'y', 'z']);
  });
});

describe('VBScript Symbol Parsing', () => {
  it('should parse VBScript functions', () => {
    const vbsCode = `Function foo(a, b)\nEnd Function\nSub bar()\nEnd Sub`;
    let fnMatch = PATTERNS.FUNCTION.exec(vbsCode);
    assert.ok(fnMatch);
    assert.strictEqual(fnMatch[4], 'foo');
    fnMatch = PATTERNS.FUNCTION.exec(vbsCode);
    assert.ok(fnMatch);
    assert.strictEqual(fnMatch[4], 'bar');
  });
});
// Reference finding and browsing would require integration tests with VS Code API mocks or extension test runner.