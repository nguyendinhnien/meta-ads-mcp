import JSZip from "jszip";

type FileForZip = {
  path: string;
  content: string;
};

/**
 * Creates a ZIP archive from a list of files and triggers a browser download.
 * File paths are stored relative to the folder root.
 */
export async function downloadFolderAsZip(
  folderName: string,
  files: FileForZip[],
): Promise<void> {
  const zip = new JSZip();

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: "blob" });
  triggerBlobDownload(blob, `${folderName}.zip`);
}

/**
 * Downloads a single file as a blob with the given filename.
 */
export function downloadFileAsBlob(
  filename: string,
  content: string,
  mimeType: string = "text/plain",
): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, filename);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
