import { ExtensionContext, workspace, window, Position, languages, IndentAction } from "vscode";
import path from "path"; // Import the 'path' module
import hoverProvider from "./hover";
import completionProvider from "./completion";
import symbolsProvider from "./symbols";
import signatureProvider from "./signature";
import definitionProvider from "./definition";
import colorProvider from "./colorprovider";
import includeLinksProvider from "./includeLinks";
import referencesProvider from "./references";
import { IncludeFile, includes } from "./includes";
import { AspSymbol, VirtualPath } from "./types";
import { addRegionHighlights } from "./highlight";
import { createDocumentSnippet } from "./snippet";

export const output = window.createOutputChannel("ASP Classic");

/** List of all built-in ASP symbols parsed once from source files. */
export const builtInSymbols = new Set<AspSymbol>();

/** Specific virtual path mappings from settings (e.g., /includes -> C:/shared/code). */
export const virtualPathMappings: VirtualPath[] = [];

/** The determined root path for the web application. */
export let webrootPath: string;

export async function activate(context: ExtensionContext): Promise<void> {

  try {
    // When there are three ''' in a row we will auto-insert more on enter
    languages.setLanguageConfiguration("asp", {
      onEnterRules: [
        {
          beforeText: /^\s*'''((?!<\/summary>).)*$/i,
          action: { indentAction: IndentAction.None, appendText: '\'\'\' ' }
        }
      ],
    });

    workspace.onDidChangeTextDocument(event => {
      if (window.activeTextEditor && event.document === window.activeTextEditor.document) {
        const changes = event.contentChanges;
        if(changes.length > 0 && changes[0].text === '\'') {
          const change = changes[0];
          if(change.range.end.character <= 1) {
            return;
          }
          const document = window.activeTextEditor.document;
          const line = document.lineAt(change.range.end.line);
          if(!line.text.endsWith("'''")) {
            return;
          }
          const editor = window.activeTextEditor;
          let insertPosition = change.range.end;
          insertPosition = new Position(insertPosition.line, insertPosition.character + 1);
          const snippet = createDocumentSnippet(document, insertPosition);
          editor.insertSnippet(snippet, insertPosition);
        }
      }
    });

    output.appendLine("Extension activating...");

    // --- START: New Webroot Detection Logic ---

    if (!workspace.workspaceFolders || workspace.workspaceFolders.length === 0) {
      output.appendLine("No workspace folder open. Cannot determine webroot.");
      return;
    }

    const workspaceRoot = workspace.workspaceFolders[0].uri.fsPath;
    const config = workspace.getConfiguration("asp");

    // 1. Look for a configured webroot variable
    const configuredWebroot = config.get<string>("webroot");
    if (configuredWebroot) {
      webrootPath = path.resolve(workspaceRoot, configuredWebroot);
      output.appendLine(`Webroot determined from 'asp.webroot' setting: ${webrootPath}`);
    } else {
      // 2. If not configured, scan for web.config
      output.appendLine("Scanning for 'web.config' to determine webroot...");
      const webConfigFiles = await workspace.findFiles('**/web.config', '**/node_modules/**', 100);

      if (webConfigFiles.length > 0) {
        // Sort by path length to find the one closest to the root
        webConfigFiles.sort((a, b) => a.fsPath.length - b.fsPath.length);
        const shortestPath = webConfigFiles[0].fsPath;
        webrootPath = path.dirname(shortestPath);
        output.appendLine(`Webroot determined from shortest 'web.config' path: ${webrootPath}`);
      } else {
        // Fallback to the workspace root if no web.config is found
        webrootPath = workspaceRoot;
        output.appendLine("Warning: No 'web.config' found. Falling back to workspace root as webroot.");
      }
    }

    // --- END: New Webroot Detection Logic ---


    var functionIncludesFile = context.asAbsolutePath("./definitions/__functions.asp");
    var objectIncludesFile = context.asAbsolutePath("./definitions/__objects.asp");

    includes.set("Global", new IncludeFile(functionIncludesFile));
    includes.set("ObjectDefs", new IncludeFile(objectIncludesFile));

    addRegionHighlights(context);

    // This section now handles ONLY specific mapping overrides
    const virtualPathOverrides = config.get<object>("virtualPaths");

    for (const virtualPath in virtualPathOverrides) {
      if (Object.prototype.hasOwnProperty.call(virtualPathOverrides, virtualPath)) {
        const physicalPath = virtualPathOverrides[virtualPath as keyof typeof virtualPathOverrides];
        virtualPathMappings.push({ virtualPath: virtualPath, physicalPath: physicalPath });
        output.appendLine(`Registered virtual path override: '${virtualPath}' -> '${physicalPath}'`);
      }
    }

    context.subscriptions.push(
      hoverProvider,
      completionProvider,
      symbolsProvider,
      signatureProvider,
      definitionProvider,
      colorProvider
      ,
      includeLinksProvider,
      referencesProvider
    );

    output.appendLine("Extension activated successfully.");

  } catch (error: any) {
    output.appendLine("Error during activation: " + error.message);
  }
}