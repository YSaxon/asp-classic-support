# Property and Member Navigation Support

The extension now supports **Go to Definition** and **Find All References** for VBScript class properties and members!

## What's New

### 1. **Property Symbol Indexing**
All `Property Get`, `Property Let`, and `Property Set` declarations are now indexed as symbols, just like functions and subs.

```vbscript
Class PayTraceRequest
    ' This property is now indexed and navigable
    Public Property Get IsProdEnvironment
        IsProdEnvironment = Not IsDevEnvironment
    End Property
    
    Public Property Let SessionTimeOut(p_value)
        m_SessionTimeOutThreshold = p_value
    End Property
End Class
```

### 2. **Global Variable Type Tracking**
The extension tracks variable assignments to infer types and enable member navigation.

```vbscript
' The extension tracks this assignment
set g_payTraceRequest = new PayTraceRequest

' Now you can Cmd+Click on IsProdEnvironment to jump to its definition!
if g_payTraceRequest.IsProdEnvironment then
    ' ...
end if
```

## Features That Now Work

### ✅ Go to Definition (Cmd+Click)
- Click on a property name like `g_payTraceRequest.IsProdEnvironment`
- Jump directly to the `Property Get IsProdEnvironment` definition in the class

### ✅ Find All References
- Right-click on a property → "Find All References"
- See all uses of that property across your codebase

### ✅ Hover Documentation
- Hover over a property to see its definition and documentation comments

### ✅ Document Outline
- Properties appear in the document outline/symbols view
- Organized under their parent classes

## How It Works

### Type Inference
The extension tracks assignments like:
```vbscript
set variableName = new ClassName
```

When you access a member:
```vbscript
variableName.PropertyName
```

The extension:
1. Looks up what type `variableName` is (e.g., `ClassName`)
2. Finds `PropertyName` in the `ClassName` definition
3. Links you to the correct definition

### Scope
- **Current file**: All symbols and assignments are tracked
- **Included files**: Via `<!--#include file="...">` and `<!--#include virtual="...">` 
- **Server script includes**: Via `<script runat="server" src="...">` tags

### Limitations
- Only tracks simple `set x = new Y` patterns (not complex expressions)
- Does not track reassignments or type changes
- Works best with statically defined classes (not dynamic properties)

## Examples

### Example 1: Property Navigation
```vbscript
Class User
    Private m_userName
    
    Public Property Get UserName
        UserName = m_userName
    End Property
    
    Public Property Let UserName(p_value)
        m_userName = p_value
    End Property
End Class

' Later in code:
dim currentUser
set currentUser = new User

' Cmd+Click on UserName here jumps to Property Get UserName above
response.write currentUser.UserName
```

### Example 2: Cross-File Navigation
**File: models/PayTraceRequest.pay**
```vbscript
Class PayTraceRequest
    Public Property Get CurrentServer
        CurrentServer = Request.ServerVariables("SERVER_NAME")
    End Property
End Class
```

**File: default.pay**
```vbscript
<!--#include virtual="models/PayTraceRequest.pay" -->
<%
set g_payTraceRequest = new PayTraceRequest

' Cmd+Click on CurrentServer jumps to the property in PayTraceRequest.pay
server = g_payTraceRequest.CurrentServer
%>
```

### Example 3: Find All References
1. Open `models/PayTraceRequest.pay`
2. Right-click on `Property Get IsProdEnvironment`
3. Select "Find All References"
4. See all places in your codebase where `.IsProdEnvironment` is accessed

## Performance

- **Efficient**: Only parses the current file and its direct includes
- **Cached**: Symbols are cached and updated incrementally
- **Heuristic**: Uses simple pattern matching (not full code flow analysis)
- **Fast**: Works for large codebases with thousands of files

## Supported Patterns

### Variable Assignments
```vbscript
set g_var = new ClassName           ✅ Tracked
Set myObj = New MyClass             ✅ Tracked
SET x=NEW Test                      ✅ Tracked
dim obj : set obj = new ClassName   ✅ Tracked
```

### Property Definitions
```vbscript
Property Get MyProp                 ✅ Indexed
Property Let MyProp(val)            ✅ Indexed
Property Set MyProp(obj)            ✅ Indexed
Public Property Get MyProp          ✅ Indexed
Private Property Let MyProp(val)    ✅ Indexed
```

## Testing

Comprehensive tests are included in `src/test/features.test.ts`:
- Property parsing tests
- Variable type tracking tests
- Assignment pattern matching tests
- Cross-file resolution tests

Run tests with:
```bash
npm test
```
