import { TextDocument, Uri, workspace } from "vscode";
import * as pathns from "path";
import * as fs from "fs";
import { virtualPathMappings, webrootPath, output } from "./extension";

export class IncludeFile {
  public Content = "";
  public Uri: Uri;
  public found: boolean = false; // Add this new property

  constructor(inputPath: string) {
    output.appendLine(`IncludeFile constructor called with path: ${inputPath}`);
    let path2 = inputPath;

    if (!pathns.isAbsolute(path2)) {
      const base =
        workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();
      path2 = pathns.resolve(base, path2);
    }

    this.Uri = Uri.file(path2);

    try {
      const st = fs.statSync(path2);
      if (st.isFile()) {
        this.Content = fs.readFileSync(path2, "utf8");
        this.found = true; // Set the flag to true on success
        output.appendLine(`File found and read successfully: ${path2}`);
      }
    } catch {
      output.appendLine(`File does not exist or cannot be read: ${path2}`);
    }
  }
}

export const includes = new Map<string, IncludeFile>();

/** Matches `<!-- #include file="myfile.asp" -->` */
export const includePattern = /<!--\s*#include\s*file="(.*?)"\s*-->/ig;
/** Matches `<!-- #include virtual="/includes/myfile.asp" -->` */
export const virtualInclude = /<!--\s*#include\s*virtual="(.*?)"\s*-->/ig;
/** Matches `<script runat="server" src="myfile.js">` */
export const serverScriptInclude = /<script\s+[^>]*runat=(?:"|')?server(?:"|')?[^>]*src=(?:"|')(.*?)(?:"|')[^>]*>/ig;

function resolveExistingFile(basePathNoExt: string): string | null {
  try {
    if (fs.statSync(basePathNoExt).isFile()) return basePathNoExt;
  } catch {}
  try {
    const jsPath = `${basePathNoExt}.js`;
    if (fs.statSync(jsPath).isFile()) return jsPath;
  } catch {}
  try {
    const vbsPath = `${basePathNoExt}.vbs`;
    if (fs.statSync(vbsPath).isFile()) return vbsPath;
  } catch {}
  try {
    const aspPath = `${basePathNoExt}.asp`;
    if (fs.statSync(aspPath).isFile()) return aspPath;
  } catch {}
  try {
    const payPath = `${basePathNoExt}.pay`;
    if (fs.statSync(payPath).isFile()) return payPath;
  } catch {}

  return null;
}

export function getImportedFiles(doc: TextDocument): [string, IncludeFile][] {
  output.appendLine(`Checking all imports for ${doc.fileName}`);
  const localIncludes: [string, IncludeFile][] = [];
  const processedMatches: string[] = [];
  const text = doc.getText();
  let match: RegExpExecArray | null;

  // 1) #include file="…"
  while ((match = includePattern.exec(text)) !== null) {
    const raw = match[1];
    const key = raw.toLowerCase();
    if (processedMatches.includes(key)) continue;

    output.appendLine(`Found #include file: ${raw}`);
    const currentDirectory = pathns.dirname(doc.fileName);
    const resolvedNoExt = pathns.resolve(currentDirectory, raw);
    const existing = resolveExistingFile(resolvedNoExt);

    if (existing) {
      localIncludes.push([`Import Statement ${raw}`, new IncludeFile(existing)]);
    } else {
      // FIX: Create a placeholder for the missing file to prevent crashes
      output.appendLine(`File not found, creating empty placeholder for: ${raw}`);
      localIncludes.push([`Import Statement ${raw}`, new IncludeFile(resolvedNoExt)]);
    }
    processedMatches.push(key);
}

  // 2) #include virtual="…"
  while ((match = virtualInclude.exec(text)) !== null) {
    const raw = match[1];
    const key = raw.toLowerCase();
    if (processedMatches.includes(key)) continue;

    output.appendLine(`Found #include virtual: ${raw}`);
    let resolvedNoExt: string | undefined;
    const override = virtualPathMappings.find(m => key.startsWith(m.virtualPath.toLowerCase()));

    if (override) {
      const remainingPath = raw.substring(override.virtualPath.length);
      resolvedNoExt = pathns.resolve(override.physicalPath, remainingPath);
    } else if (webrootPath) {
      const relativePath = raw.startsWith('/') ? raw.substring(1) : raw;
      resolvedNoExt = pathns.resolve(webrootPath, relativePath);
    }

    if (resolvedNoExt) {
      const existing = resolveExistingFile(resolvedNoExt);
      if (existing) {
        localIncludes.push([`Import Statement ${raw}`, new IncludeFile(existing)]);
      } else {
        // FIX: Create a placeholder for the missing file to prevent crashes
        output.appendLine(`File not found, creating empty placeholder for: ${raw}`);
        localIncludes.push([`Import Statement ${raw}`, new IncludeFile(resolvedNoExt)]);
      }
    }
    processedMatches.push(key);
  }

  // 3) <script runat="server" src="…">
  while ((match = serverScriptInclude.exec(text)) !== null) {
    const raw = match[1];
    const key = raw.toLowerCase();
    if (processedMatches.includes(key)) continue;

    output.appendLine(`Found server-side JS include: ${raw}`);
    let resolvedNoExt: string | undefined;

    if (raw.startsWith('/')) {
      const override = virtualPathMappings.find(m => key.startsWith(m.virtualPath.toLowerCase()));
      if (override) {
        const remainingPath = raw.substring(override.virtualPath.length);
        resolvedNoExt = pathns.resolve(override.physicalPath, remainingPath);
      } else if (webrootPath) {
        const relativePath = raw.substring(1);
        resolvedNoExt = pathns.resolve(webrootPath, relativePath);
      }
    } else {
      const currentDirectory = pathns.dirname(doc.fileName);
      resolvedNoExt = pathns.resolve(currentDirectory, raw);
    }

    if (resolvedNoExt) {
      const existing = resolveExistingFile(resolvedNoExt);
      if (existing) {
        localIncludes.push([`Server Script ${raw}`, new IncludeFile(existing)]);
      } else {
        // FIX: Create a placeholder for the missing file to prevent crashes
        output.appendLine(`File not found, creating empty placeholder for: ${raw}`);
        localIncludes.push([`Server Script ${raw}`, new IncludeFile(resolvedNoExt)]);
      }
    }
    processedMatches.push(key);
  }

  output.appendLine(`Finished processing imports, found ${localIncludes.length} includes`);
  return localIncludes;
}

// Export the helper so other providers can reuse it for resolving paths
export { resolveExistingFile };