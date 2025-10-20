# JavaScript Server-Side Script Support

The extension now supports **JavaScript code inside ASP files** when using `<script runat="server" language="javascript">` blocks!

## What Works

All IntelliSense features now work for JavaScript functions and variables defined in server-side script blocks:

### Example

```asp
<!--#include virtual="controllers/MessageController.pay" -->
<%
' VBScript code
dim g_MessageController : set g_MessageController = jsMessageController()
%>
```

**MessageController.pay:**
```asp
<script runat="server" language="javascript">
var jsMessageController = (function() {
  'use strict';
  var result = {};

  function instance() {
    this.error = "";
    this.captureMessageSave = function() {
      // ...
    };
  }

  return function () {
    return new instance();
  };
}());
</script>
```

### Features That Now Work:

1. ✅ **Go to Definition** (Cmd+Click on `jsMessageController` → jumps to definition)
2. ✅ **Find All References** (See all uses of `jsMessageController` across files)
3. ✅ **Hover Documentation** (Hover over function names to see info)
4. ✅ **Document Symbols/Outline** (Functions and variables appear in outline)
5. ✅ **IntelliSense** (Auto-completion for JavaScript symbols)

### Supported JavaScript Patterns

The extension recognizes:
- **Function declarations**: `function myFunction(param1, param2) { }`
- **Variable declarations**: `var myVar`, `let myLet`, `const myConst`
- **Parameters**: Function parameters are indexed and searchable

### How It Works

The extension now:
1. Detects `<script runat="server" language="javascript">` blocks
2. Parses JavaScript symbols within those blocks
3. Makes them available for cross-file navigation
4. Integrates them with the existing VBScript symbol system

### Mixed Language Support

You can now have **both VBScript and JavaScript** in the same file:

```asp
<!--#include virtual="includes/header.pay" -->

<script runat="server" language="javascript">
function jsHelper(data) {
  return data.toUpperCase();
}
</script>

<%
' VBScript calling JavaScript
response.write jsHelper("hello")
%>
```

Both the JavaScript function `jsHelper` and any VBScript functions will be indexed and navigable!
