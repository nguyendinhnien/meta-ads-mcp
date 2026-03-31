export type ClaudeFileEntry = {
  path: string;
  size_bytes: number;
  modified: number;
  mime_type: string;
};

export type ClaudeFileTreeNode = {
  name: string;
  children: ClaudeFileTreeNode[];
  files: ClaudeFileEntry[];
};

/**
 * Builds a recursive tree from a flat list of claude file entries.
 *
 * Example input paths:
 *   "ua-daily-pipeline/SKILL.md"
 *   "ua-daily-pipeline/scripts/run.py"
 *   "report-skill/SKILL.md"
 *   "MEMORY.md"
 *
 * Produces a root node whose children are top-level folders,
 * with nested sub-folders at arbitrary depth.
 * Files with no "/" go into root.files.
 * Children and files are sorted alphabetically at every level.
 */
export function parseClaudeFilesTree(
  files: ClaudeFileEntry[],
): ClaudeFileTreeNode {
  const root: ClaudeFileTreeNode = {
    name: "__root__",
    children: [],
    files: [],
  };

  for (const file of files) {
    const segments = file.path.split("/");
    const fileName = segments.pop()!;
    let current = root;

    // Walk/create folders for each directory segment
    for (const segment of segments) {
      let child = current.children.find((c) => c.name === segment);
      if (!child) {
        child = { name: segment, children: [], files: [] };
        current.children.push(child);
      }
      current = child;
    }

    current.files.push(file);
  }

  // Sort recursively
  sortNode(root);
  return root;
}

function sortNode(node: ClaudeFileTreeNode) {
  node.children.sort((a, b) => a.name.localeCompare(b.name));
  node.files.sort((a, b) => a.path.localeCompare(b.path));
  for (const child of node.children) {
    sortNode(child);
  }
}

/**
 * Returns the path of the first file found via depth-first traversal, or null if empty.
 */
export function getFirstClaudeFilePath(
  root: ClaudeFileTreeNode,
): string | null {
  if (root.files.length > 0) return root.files[0].path;
  for (const child of root.children) {
    const result = getFirstClaudeFilePath(child);
    if (result) return result;
  }
  return null;
}

/**
 * Collects all files from the tree recursively into a flat array.
 */
export function collectAllFiles(
  node: ClaudeFileTreeNode,
): ClaudeFileEntry[] {
  const result: ClaudeFileEntry[] = [...node.files];
  for (const child of node.children) {
    result.push(...collectAllFiles(child));
  }
  return result;
}

/**
 * Maps a mime_type string to a Monaco Editor language identifier.
 */
export function mimeTypeToMonacoLanguage(mimeType: string): string {
  const map: Record<string, string> = {
    "text/markdown": "markdown",
    "text/x-python": "python",
    "text/yaml": "yaml",
    "application/json": "json",
  };
  return map[mimeType] ?? "plaintext";
}
