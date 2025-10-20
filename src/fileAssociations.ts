import { workspace } from "vscode";

/**
 * Gets all file extensions that are associated with the ASP language,
 * including both default extensions (.asp, .asa, .inc) and custom extensions
 * defined in the user's files.associations settings.
 */
export function getAspFileExtensions(): string[] {
	// Default extensions from package.json
	const defaultExtensions = [".asp", ".asa", ".inc"];

	// Get custom file associations from settings
	const fileAssociations = workspace.getConfiguration().get<{ [key: string]: string }>("files.associations", {});

	// Find all patterns associated with "asp" language
	const customExtensions = Object.keys(fileAssociations)
		.filter(pattern => fileAssociations[pattern] === "asp")
		.map(pattern => {
			// Convert glob patterns to extensions
			// "**/*.customext" -> ".customext"
			const match = pattern.match(/\*+\/?\*?\.(\w+)$/);
			return match ? `.${match[1]}` : null;
		})
		.filter((ext): ext is string => ext !== null);

	// Combine and deduplicate
	return [...new Set([...defaultExtensions, ...customextExtensions])];
}

/**
 * Gets a glob pattern to match all ASP files based on configured extensions
 * @returns A glob pattern like "**\/*.{asp,asa,inc,custom}"
 */
export function getAspFileGlobPattern(): string {
	const extensions = getAspFileExtensions();
	const extensionsWithoutDot = extensions.map(ext => ext.replace(/^\./, ""));

	if (extensionsWithoutDot.length === 1) {
		return `**/*${extensions[0]}`;
	}

	return `**/*.{${extensionsWithoutDot.join(",")}}`;
}
