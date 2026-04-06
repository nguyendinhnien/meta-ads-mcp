export type ReportFileEntry = {
  path: string;
  size_bytes: number;
  modified: number;
  mime_type: string;
};

export type ReportTreeNode = {
  name: string;
  children: ReportTreeNode[];
  files: ReportFileEntry[];
};

/**
 * Builds a recursive tree from a flat list of report file entries.
 * Files with no "/" go into root.files.
 * Children and files are sorted alphabetically at every level.
 */
export function parseReportTree(files: ReportFileEntry[]): ReportTreeNode {
  const root: ReportTreeNode = { name: "__root__", children: [], files: [] };

  for (const file of files) {
    const segments = file.path.split("/");
    const fileName = segments.pop()!;
    let current = root;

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

  sortNode(root);
  return root;
}

function sortNode(node: ReportTreeNode) {
  node.children.sort((a, b) => a.name.localeCompare(b.name));
  node.files.sort((a, b) => a.path.localeCompare(b.path));
  for (const child of node.children) {
    sortNode(child);
  }
}

/**
 * Returns the path of the first file found via depth-first traversal, or null if empty.
 */
export function getFirstReportPath(root: ReportTreeNode): string | null {
  if (root.files.length > 0) return root.files[0].path;
  for (const child of root.children) {
    const result = getFirstReportPath(child);
    if (result) return result;
  }
  return null;
}

/**
 * Collects all files from the tree recursively into a flat array.
 */
export function collectAllReportFiles(node: ReportTreeNode): ReportFileEntry[] {
  const result: ReportFileEntry[] = [...node.files];
  for (const child of node.children) {
    result.push(...collectAllReportFiles(child));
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
    "text/csv": "plaintext",
    "text/plain": "plaintext",
    "text/html": "html",
  };
  return map[mimeType] ?? "plaintext";
}
