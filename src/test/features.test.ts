import * as assert from 'assert';
import * as PATTERNS from '../patterns';

describe('File Associations', () => {
  it('should support custom file extensions via pattern matching', () => {
    // Test that the pattern would match various extensions
    const testExtensions = ['*.pay', '*.custom', '**/*.asp'];
    const extPattern = /\*+\/?\*?\.(\w+)$/;

    testExtensions.forEach(pattern => {
      const match = pattern.match(extPattern);
      assert.ok(match, `Should match pattern: ${pattern}`);
      assert.ok(match[1], `Should extract extension from: ${pattern}`);
    });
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
    const fnPattern = new RegExp(PATTERNS.FUNCTION.source, 'img');
    let fnMatch = fnPattern.exec(vbsCode);
    assert.ok(fnMatch);
    assert.strictEqual(fnMatch[5], 'foo');
    fnMatch = fnPattern.exec(vbsCode);
    assert.ok(fnMatch);
    assert.strictEqual(fnMatch[5], 'bar');
  });

  it('should parse VBScript properties', () => {
    const vbsCode = `Property Get MyProperty\nEnd Property\nProperty Let MyProperty(val)\nEnd Property`;
    const propPattern = new RegExp(PATTERNS.PROP.source, 'img');
    let propMatch = propPattern.exec(vbsCode);
    assert.ok(propMatch);
    assert.strictEqual(propMatch[4], 'MyProperty');
    assert.strictEqual(propMatch[3], 'Get');
    propMatch = propPattern.exec(vbsCode);
    assert.ok(propMatch);
    assert.strictEqual(propMatch[4], 'MyProperty');
    assert.strictEqual(propMatch[3], 'Let');
  });
});describe('Server Script Block Pattern', () => {
  it('should match server-side script blocks', () => {
    const code = `<script runat="server" language="javascript">function test() {}</script>`;
    const scriptPattern = new RegExp(PATTERNS.SERVER_SCRIPT_BLOCK.source, 'gi');
    const match = scriptPattern.exec(code);
    assert.ok(match);
    assert.strictEqual(match[1], 'javascript');
    assert.ok(match[2].includes('function test()'));
  });

  it('should match VBScript server blocks', () => {
    const code = `<script runat="server" language="vbscript">Function Test()\nEnd Function</script>`;
    const scriptPattern = new RegExp(PATTERNS.SERVER_SCRIPT_BLOCK.source, 'gi');
    const match = scriptPattern.exec(code);
    assert.ok(match);
    assert.strictEqual(match[1], 'vbscript');
  });
});

describe('Variable Type Tracking', () => {
  it('should parse set-new assignments', () => {
    const vbsCode = `set g_apiRequest = new apiRequest\nset myObj = New MyClass`;
    const assignPattern = new RegExp(PATTERNS.SET_NEW_ASSIGNMENT.source, 'gi');
    let assignMatch = assignPattern.exec(vbsCode);
    assert.ok(assignMatch);
    assert.strictEqual(assignMatch[1].toLowerCase(), 'g_apirequest');
    assert.strictEqual(assignMatch[2], 'apiRequest');
    assignMatch = assignPattern.exec(vbsCode);
    assert.ok(assignMatch);
    assert.strictEqual(assignMatch[1].toLowerCase(), 'myobj');
    assert.strictEqual(assignMatch[2], 'MyClass');
  });

  it('should parse various set-new patterns', () => {
    const testCases = [
      { code: 'set obj = new ClassName', varName: 'obj', className: 'ClassName' },
      { code: 'Set MyVar = New MyType', varName: 'myvar', className: 'MyType' },
      { code: 'SET x=NEW Test', varName: 'x', className: 'Test' }
    ];

    testCases.forEach(tc => {
      const assignPattern = new RegExp(PATTERNS.SET_NEW_ASSIGNMENT.source, 'gi');
      const match = assignPattern.exec(tc.code);
      assert.ok(match, `Should match: ${tc.code}`);
      assert.strictEqual(match[1].toLowerCase(), tc.varName);
      assert.strictEqual(match[2], tc.className);
    });
  });
});

// Reference finding and browsing would require integration tests with VS Code API mocks or extension test runner.