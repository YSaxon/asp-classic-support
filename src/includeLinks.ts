import { DocumentLinkProvider, DocumentLink, languages, TextDocument, Range, Uri, CancellationToken, ProviderResult } from "vscode";
import { includePattern, virtualInclude, serverScriptInclude, resolveExistingFile } from "./includes";
import * as pathns from "path";
import { output, virtualPathMappings, webrootPath } from "./extension";

function createLink(doc: TextDocument, match: RegExpExecArray, indexOffset = 0, isVirtual = false): DocumentLink | null {
  const raw = match[1];
  try {
    const start = doc.positionAt(match.index + match[0].indexOf(match[1]) + indexOffset);
    const end = doc.positionAt(match.index + match[0].indexOf(match[1]) + match[1].length + indexOffset);
    let resolvedNoExt: string | undefined;

    if (!isVirtual && !raw.startsWith('/')) {
      const currentDirectory = pathns.dirname(doc.fileName);
      resolvedNoExt = pathns.resolve(currentDirectory, raw);
    } else if (!isVirtual && raw.startsWith('/')) {
      // absolute virtual-like path but using file include
      const override = virtualPathMappings.find(m => raw.toLowerCase().startsWith(m.virtualPath.toLowerCase()));
      if (override) {
        const remainingPath = raw.substring(override.virtualPath.length);
        resolvedNoExt = pathns.resolve(override.physicalPath, remainingPath);
      } else if (webrootPath) {
        const relativePath = raw.startsWith('/') ? raw.substring(1) : raw;
        resolvedNoExt = pathns.resolve(webrootPath, relativePath);
      }
    } else if (isVirtual) {
      const key = raw.toLowerCase();
      const override = virtualPathMappings.find(m => key.startsWith(m.virtualPath.toLowerCase()));

      if (override) {
        const remainingPath = raw.substring(override.virtualPath.length);
        resolvedNoExt = pathns.resolve(override.physicalPath, remainingPath);
      } else if (webrootPath) {
        const relativePath = raw.startsWith('/') ? raw.substring(1) : raw;
        resolvedNoExt = pathns.resolve(webrootPath, relativePath);
      }
    }

    let target: Uri | undefined;
    if (resolvedNoExt) {
      const existing = resolveExistingFile(resolvedNoExt);
      if (existing) {
        target = Uri.file(existing);
      } else {
        // point to the guessed path even if file missing so user can create it
        target = Uri.file(resolvedNoExt + "");
      }
    }

    if (target) {
      const link = new DocumentLink(new Range(start, end), target);
      return link;
    }
  } catch (err) {
    output.appendLine(`Error creating DocumentLink: ${err}`);
  }
  return null;
}

const provider: DocumentLinkProvider = {
  provideDocumentLinks(doc: TextDocument, _token: CancellationToken): ProviderResult<DocumentLink[]> {
    try {
      const links: DocumentLink[] = [];
      const text = doc.getText();
      let match: RegExpExecArray | null;

      // file includes
      while ((match = includePattern.exec(text)) !== null) {
        const link = createLink(doc, match, 0, false);
        if (link) links.push(link);
      }

      // virtual includes
      while ((match = virtualInclude.exec(text)) !== null) {
        const link = createLink(doc, match, 0, true);
        if (link) links.push(link);
      }

      // server script includes
      while ((match = serverScriptInclude.exec(text)) !== null) {
        const link = createLink(doc, match, 0, false);
        if (link) links.push(link);
      }

      return links;
    } catch (err) {
      output.appendLine(`provideDocumentLinks error: ${err}`);
      return null;
    }
  }
};

export default languages.registerDocumentLinkProvider({ scheme: "file", language: "asp" }, provider);
