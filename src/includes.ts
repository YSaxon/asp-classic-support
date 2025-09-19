import { TextDocument, Uri, workspace } from "vscode";
import * as pathns from "path";
import * as fs from "fs";
import { virtualPathMappings, webrootPath, output } from "./extension";

export class IncludeFile {
  Content = "";
  Uri: Uri;

  constructor(inputPath: string) {
    output.appendLine(`IncludeFile constructor called with path: ${inputPath}`);
    let path2 = inputPath;

    // Resolve relative to workspace root if available, otherwise to CWD
    if (!pathns.isAbsolute(path2)) {
      const base =
        workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();
      output.appendLine(`Path is relative, resolving from base: ${base}`);
      path2 = pathns.resolve(base, path2);
      output.appendLine(`Resolved absolute path: ${path2}`);
    }

    this.Uri = Uri.file(path2);
    output.appendLine(`Created Uri: ${this.Uri.fsPath}`);

    try {
      const st = fs.statSync(path2);
      if (st.isFile()) {
        output.appendLine(`File exists and is a file, reading content`);
        this.Content = fs.readFileSync(path2, "utf8");
        output.appendLine(`Content read successfully, length: ${this.Content.length}`);
      } else {
        output.appendLine(`Path exists but is not a file: ${path2}`);
      }
    } catch {
      output.appendLine(`File does not exist or cannot stat: ${path2}`);
    }
  }
}

export const includes = new Map<string, IncludeFile>();

/** Matches `<!-- #include file="myfile.asp" -->` */
export const includePattern = /<!--\s*#include\s*file="(.*?)"\s*-->/ig;
export const virtualInclude = /<!--\s*#include\s*virtual="(.*?)"\s*-->/ig;

function resolveExistingFile(basePathNoExt: string): string | null {
  // Try exact
  try {
    if (fs.statSync(basePathNoExt).isFile()) return basePathNoExt;
  } catch {}

  // Try .vbs
  try {
    const v = `${basePathNoExt}.vbs`;
    if (fs.statSync(v).isFile()) return v;
  } catch {}

  // Optionally: try .asp / .pay fallbacks if relevant to your stack:
  try {
    const a = `${basePathNoExt}.asp`;
    if (fs.statSync(a).isFile()) return a;
  } catch {}
  try {
    const p = `${basePathNoExt}.pay`;
    if (fs.statSync(p).isFile()) return p;
  } catch {}

  return null;
}

/** Gets any included files in the given document. */
export function getImportedFiles(doc: TextDocument): [string, IncludeFile][] {
  output.appendLine(`Checking imports for ${doc.fileName}`);
  const localIncludes: [string, IncludeFile][] = [];
  const processedMatches: string[] = [];

  const text = doc.getText();
  let match: RegExpExecArray | null;

  // 1) #include file="…"
  while ((match = includePattern.exec(text)) !== null) {
    const raw = match[1];
    const key = raw.toLowerCase();
    output.appendLine(`Found #include file match: ${raw}`);

    if (processedMatches.indexOf(key) !== -1) {
      output.appendLine(`Match already processed, skipping: ${raw}`);
      continue;
    }

    const currentDirectory = pathns.dirname(doc.fileName);
    const resolvedNoExt = pathns.resolve(currentDirectory, raw);
    output.appendLine(`Resolved path: ${resolvedNoExt}`);

    const existing = resolveExistingFile(resolvedNoExt);
    if (existing) {
      output.appendLine(`File exists at: ${existing}, creating IncludeFile`);
      localIncludes.push([`Import Statement ${raw}`, new IncludeFile(existing)]);
    } else {
      output.appendLine(`No file found at ${resolvedNoExt} (or .vbs/.asp/.pay)`);
    }

    processedMatches.push(key);
    output.appendLine(`Added to processed matches: ${key}`);
  }

  // 2) #include virtual="…"
  while ((match = virtualInclude.exec(text)) !== null) {
    const raw = match[1];
    const key = raw.toLowerCase();
    output.appendLine(`Found #include virtual match: ${raw}`);

    if (processedMatches.indexOf(key) !== -1) {
      output.appendLine(`Virtual match already processed, skipping: ${raw}`);
      continue;
    }

    output.appendLine(`Processing virtual include: ${raw}`);
    // Find the first mapping where raw begins with the virtual prefix
    const myVirtualPath = virtualPathMappings.find(v =>
      key.startsWith(v.virtualPath.toLowerCase())
    );

    output.appendLine(`Looking for virtual path mapping for: ${raw}`);
    if (!myVirtualPath) {
      output.appendLine(`No virtual path mapping found for: ${raw}, skipping`);

			//try to resolve relative to webroot if set
			if (webrootPath) {
				const resolvedNoExt = pathns.resolve(webrootPath, raw);
				output.appendLine(`Trying to resolve relative to webroot: ${resolvedNoExt}`);
				const existing = resolveExistingFile(resolvedNoExt);
				if (existing) {
					output.appendLine(`Virtual file exists at: ${existing}, creating IncludeFile`);
					localIncludes.push([`Import Statement ${raw}`, new IncludeFile(existing)]);
					processedMatches.push(key);
					output.appendLine(`Added virtual include to processed matches: ${key}`);
				} else {
					output.appendLine(`No virtual file found at ${resolvedNoExt} (or .vbs/.asp/.pay)`);
				}
			}

			// IMPORTANT: do NOT return; just skip this match
      continue;
    }

    // Replace prefix and normalize to absolute
    const replaced = raw.replace(
      myVirtualPath.virtualPath,
      myVirtualPath.physicalPath
    );
    const base =
      pathns.isAbsolute(myVirtualPath.physicalPath)
        ? undefined
        : workspace.workspaceFolders?.[0]?.uri.fsPath ?? process.cwd();
    const resolvedNoExt = base
      ? pathns.resolve(base, replaced)
      : pathns.resolve(replaced);

    output.appendLine(`Resolved virtual path candidate: ${resolvedNoExt}`);

    const existing = resolveExistingFile(resolvedNoExt);
    if (existing) {
      output.appendLine(`Virtual file exists at: ${existing}, creating IncludeFile`);
      localIncludes.push([`Import Statement ${raw}`, new IncludeFile(existing)]);
    } else {
      output.appendLine(
        `No virtual file found at ${resolvedNoExt} (or .vbs/.asp/.pay)`
      );
    }

    processedMatches.push(key);
    output.appendLine(`Added virtual include to processed matches: ${key}`);
  }

  output.appendLine(`Finished processing imports, found ${localIncludes.length} includes`);
  return localIncludes;
}
