import { Position, Range, TextDocument } from "vscode";
import { ASP_BRACKETS, SERVER_SCRIPT_BLOCK } from "./patterns";
import { AspRegion } from "./types";

export function replaceCharacter(origString: string, replaceChar: string, index: number) {
  let firstPart = origString.substr(0, index);
  let lastPart = origString.substr(index + 1);

  let newString = firstPart + replaceChar + lastPart;
  return newString;
}


export function regionIsInsideAspRegion(regions: AspRegion[], position: Position): boolean {
  for(const region of regions) {
    if(region.codeBlock.contains(position)) {
      return true;
    }
  }

  return false;
}

export function getRegionsInsideRange(regions: AspRegion[], range: Range): Range[] {

  const interiorRegions: Range[] = [];

  for(const region of regions) {
    if(range.contains(region.codeBlock)) {
      interiorRegions.push(region.codeBlock);
    }
  }

  return interiorRegions;
}

export function getAspRegions(doc: TextDocument): AspRegion[] {

		// If we're not in an ASP context, no need to decorate
		if (doc.languageId != "asp") {
			return [];
		}

		const text = doc.getText();
		// const brackets: DecorationOptions[] = [];
		const brackets: Range[] = [];

		let match: RegExpExecArray;

		// First, find all <% %> brackets
		while (match = ASP_BRACKETS.exec(text)) {

			// Bracket start
			const startPos = doc.positionAt(match.index);

			// Bracket end
			const endPos = doc.positionAt(match.index + match[0].length);

			// const decoration = { range: new Range(startPos, endPos) };

			brackets.push(new Range(startPos, endPos));
		}

		let index = 0;
		let max = brackets.length;

		const aspRegions: AspRegion[] = [];

		// Pair up opening <% with closing %>
		brackets.forEach(element => {

			if(index + 1 < max) {


				const start = brackets[index];
				const end = brackets[index + 1];
				const block = new Range(start.end, end.start);

				aspRegions.push({
					openingBracket: start,
					codeBlock: block,
					closingBracket: end
				})
			}

			index += 2;
		});

		// Also find server-side script blocks: <script runat="server">...</script>
		const scriptPattern = new RegExp(SERVER_SCRIPT_BLOCK.source, 'gi');
		while (match = scriptPattern.exec(text)) {
			const fullMatchStart = match.index;
			const fullMatchEnd = match.index + match[0].length;

			// Find where the actual content starts (after the opening tag)
			const openingTagMatch = match[0].match(/<script[^>]*>/i);
			if (openingTagMatch) {
				const contentStart = fullMatchStart + openingTagMatch[0].length;
				const contentEnd = fullMatchEnd - '</script>'.length;

				const openingBracket = new Range(
					doc.positionAt(fullMatchStart),
					doc.positionAt(contentStart)
				);
				const codeBlock = new Range(
					doc.positionAt(contentStart),
					doc.positionAt(contentEnd)
				);
				const closingBracket = new Range(
					doc.positionAt(contentEnd),
					doc.positionAt(fullMatchEnd)
				);

				aspRegions.push({
					openingBracket,
					codeBlock,
					closingBracket,
					language: match[1]?.toLowerCase() // 'javascript' or 'vbscript'
				});
			}
		}

		return aspRegions;
}

/** Returns true when we are inside an ASP code block. */
export function positionIsInsideAspRegion(doc: TextDocument, position: Position): { isInsideRegion: boolean, regions: AspRegion[]} {

  const regions = getAspRegions(doc);

  if(regions.length === 0) {
    return { isInsideRegion: false, regions: regions};
  }

  for(const region of regions) {
    if(region.codeBlock.contains(position)) {
      return { isInsideRegion: true, regions: regions};
    }
  }

  return { isInsideRegion: false, regions: regions};

}