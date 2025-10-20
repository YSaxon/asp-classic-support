# File Associations Support

This extension now dynamically supports custom file extensions through VS Code's `files.associations` setting.

## How to Configure Custom Extensions

If you have custom file extensions that contain ASP code (like `.customext`, etc.), add them to your settings:

```json
{
  "files.associations": {
    "*.customext": "asp",
    "*.myext": "asp"
  }
}
```

## What This Enables

Once configured, the extension will automatically:

1. ✅ **Include file resolution**: When resolving `<!-- #include file="myfile" -->`, the extension will try `.customext`, etc.
2. ✅ **Find All References**: Searches will include all files with your custom extensions
3. ✅ **Document links**: Command+click on include statements will work with custom extensions
4. ✅ **Symbol resolution**: IntelliSense and Go to Definition work across custom file types

## Example

With this setting:
```json
{
  "files.associations": {
    "*.customext": "asp"
  }
}
```

These will all work:
- `<!-- #include file="utilities" -->` → resolves to `utilities.customext`
- Find All References on a function will search `.customext` files
- Command+click on includes will link to `.customext` files
- All IntelliSense features work in `.customext` files

## Default Extensions

The extension supports these extensions by default:
- `.asp`
- `.asa` (ASP Application files)
- `.inc` (Include files)
