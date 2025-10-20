import { DocumentSymbol, Range } from "vscode";

export interface AspSymbol {
	symbol?: DocumentSymbol;
  isTopLevel: boolean;
	sourceFile: string;

	/** The full path of the source file this symbol originates from. */
	sourceFilePath: string;

	/** The definition of the symbol, e.g. `Dim someVariable` or `Class MyClass` */
	definition?: string;

	parentName?: string;

	regionStartLine?: number;
	regionEndLine?: number;

	/** A list of parameters, if they exist. */
	parameters?: DocumentSymbol[];

	documentation?: AspDocumentation;

	isBuiltIn: boolean;
}

export interface AspDocumentation {
	rawSummary: string;
	summary?: string;
	parameters?: AspParameterDocumentation[];
}

export interface AspParameterDocumentation {
	name: string,
	summary: string;
}

export interface AspRegion {
	openingBracket: Range;
	codeBlock: Range;
	closingBracket: Range;
	/** Language of the code block: 'vbscript' (default), 'javascript', etc. */
	language?: string;
}

export interface VirtualPath {
	virtualPath: string;
	physicalPath: string;
}

/** Tracks the inferred type of a variable based on assignment */
export interface VariableTypeInfo {
	/** Variable name (e.g., 'g_apiRequest') */
	variableName: string;
	/** Inferred class name (e.g., 'apiRequest') */
	className: string;
	/** File where the assignment was found */
	sourceFile: string;
}