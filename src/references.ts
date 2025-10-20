import { languages, Location, TextDocument, Position, CancellationToken, ReferenceContext, workspace, Uri } from "vscode";
import { getSymbolAtPosition, currentDocSymbols } from "./symbols";
import { builtInSymbols } from "./extension";
import { getAspRegions, positionIsInsideAspRegion } from "./region";
import { getImportedFiles } from "./includes";
import { getAspFileGlobPattern } from "./fileAssociations";
import * as path from "path";

/**
 * Provides references (find all uses) for a symbol across the workspace
 */
async function provideReferences(
	doc: TextDocument,
	position: Position,
	context: ReferenceContext,
	token: CancellationToken
): Promise<Location[]> {

	// Get the symbol at the cursor position
	const item = getSymbolAtPosition(doc, position);

	if (!item) {
		return [];
	}

	const references: Location[] = [];
	const symbolName = item.symbol.name.toLowerCase();
	const parentName = item.parentName?.toLowerCase();

	// Include the definition if requested
	if (context.includeDeclaration) {
		const defUri = Uri.file(item.sourceFilePath);
		references.push(new Location(defUri, item.symbol.range));
	}

	// Get all files to search
	const filesToSearch = new Set<string>();

	// Add current document
	filesToSearch.add(doc.uri.fsPath);

	// Add all imported files from current document
	const importedFiles = getImportedFiles(doc);
	for (const [filePath, _] of importedFiles) {
		filesToSearch.add(filePath);
	}

	// Add all ASP files in workspace (using files.associations for custom extensions)
	const aspGlobPattern = getAspFileGlobPattern();
	const aspFiles = await workspace.findFiles(aspGlobPattern, "**/node_modules/**");
	for (const file of aspFiles) {
		filesToSearch.add(file.fsPath);
	}

	// Search each file for references
	for (const filePath of filesToSearch) {
		if (token.isCancellationRequested) {
			break;
		}

		try {
			const fileUri = Uri.file(filePath);
			const fileDoc = await workspace.openTextDocument(fileUri);

			// Get ASP regions for this file
			const aspRegions = getAspRegions(fileDoc);

			if (aspRegions.length === 0) {
				continue;
			}

			// Search line by line for the symbol
			for (let lineNum = 0; lineNum < fileDoc.lineCount; lineNum++) {
				const line = fileDoc.lineAt(lineNum);
				const lineText = line.text;

				// Skip empty lines and comments
				if (line.isEmptyOrWhitespace || lineText.trim().startsWith("'")) {
					continue;
				}

				// Find all occurrences of the symbol name in this line
				let index = 0;
				while ((index = lineText.toLowerCase().indexOf(symbolName, index)) !== -1) {
					const symbolPosition = new Position(lineNum, index);

					// Check if this position is inside an ASP region
					if (!positionIsInsideAspRegion(fileDoc, symbolPosition).isInsideRegion) {
						index++;
						continue;
					}

					// Check if this is actually a word boundary (not part of another identifier)
					const wordRange = fileDoc.getWordRangeAtPosition(symbolPosition);
					if (wordRange && fileDoc.getText(wordRange).toLowerCase() === symbolName) {
						// Check if the parent matches (for object.method references)
						const foundParent = getParentOfMember(fileDoc, symbolPosition);

						// If both have parents, they must match
						if (parentName && foundParent?.toLowerCase() !== parentName) {
							index++;
							continue;
						}

						// If the definition has a parent but this reference doesn't, skip
						if (parentName && !foundParent) {
							index++;
							continue;
						}

						references.push(new Location(fileUri, wordRange));
					}

					index++;
				}
			}
		} catch (error) {
			// Skip files that can't be opened
			continue;
		}
	}

	return references;
}

/** Looks behind a word for the preceding word as a parent {parent}.{position} */
function getParentOfMember(doc: TextDocument, position: Position): string {
	const wordRange = doc.getWordRangeAtPosition(position);

	if (!wordRange) {
		return;
	}

	// If we're at the start of the line, return nothing
	if (wordRange.start.character <= 1) {
		return;
	}

	const precedingCharacterIndex = wordRange.start.character - 1;
	const lineText = doc.lineAt(position.line).text;
	const precedingCharacter = lineText[precedingCharacterIndex];

	if (precedingCharacter !== '.') {
		return;
	}

	const precedingWordRange = doc.getWordRangeAtPosition(new Position(position.line, precedingCharacterIndex - 1));

	return doc.getText(precedingWordRange);
}

export default languages.registerReferenceProvider(
	{ scheme: "file", language: "asp" },
	{ provideReferences }
);
