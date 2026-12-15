/**
 * Klaritee Focus — File Upload Client Helper
 *
 * Client-side helper that POSTs a File to /api/extract-text and pipes
 * the returned plaintext into a setter (typically a useState setter on
 * the textarea value).
 *
 * Performs client-side pre-flight validation (extension + size) so
 * obviously-bad files never make a network round trip. Server-side
 * validation in /api/extract-text is the authoritative gate; this is
 * just a fast-fail UX layer.
 *
 * No engine imports. No persistence. No global state.
 */

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const ACCEPTED_EXTENSIONS = ["pdf", "docx", "txt", "md"] as const;

export const FILE_INPUT_ACCEPT = ".pdf,.docx,.txt,.md";

export interface FileUploadCallbacks {
  /** Called with the parsed plaintext on success. */
  onText: (text: string) => void;
  /** Called with a user-facing error message on any failure. */
  onError: (message: string) => void;
  /** Optional. Called with true when upload starts, false when it ends. */
  onLoading?: (loading: boolean) => void;
  /** Optional. Called with the original filename on success. */
  onFilename?: (filename: string) => void;
}

function getExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  if (dot === -1) return "";
  return filename.slice(dot + 1).toLowerCase();
}

function isAcceptedExtension(ext: string): boolean {
  return (ACCEPTED_EXTENSIONS as readonly string[]).includes(ext);
}

/**
 * Upload a single file and pipe the parsed plaintext into the provided callbacks.
 *
 * Always sets onLoading(false) before returning, success or failure.
 */
export async function handleFileUpload(
  file: File,
  callbacks: FileUploadCallbacks,
): Promise<void> {
  const { onText, onError, onLoading, onFilename } = callbacks;

  const ext = getExtension(file.name);
  if (!isAcceptedExtension(ext)) {
    onError("Unsupported file type. Please upload a .pdf, .docx, .txt, or .md file.");
    return;
  }

  if (file.size === 0) {
    onError("File is empty.");
    return;
  }

  if (file.size > MAX_FILE_BYTES) {
    onError("File too large. Maximum size is 10MB.");
    return;
  }

  onLoading?.(true);

  try {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch("/api/extract-text", {
      method: "POST",
      body: formData,
    });

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      onError("Failed to process file. Please try again.");
      return;
    }

    if (!response.ok) {
      const errMessage =
        payload &&
        typeof payload === "object" &&
        "error" in payload &&
        typeof (payload as { error: unknown }).error === "string"
          ? (payload as { error: string }).error
          : "Failed to process file. Please try again.";
      onError(errMessage);
      return;
    }

    if (
      !payload ||
      typeof payload !== "object" ||
      !("text" in payload) ||
      typeof (payload as { text: unknown }).text !== "string"
    ) {
      onError("Failed to process file. Please try again.");
      return;
    }

    const { text } = payload as { text: string; filename?: string };
    const filename =
      "filename" in payload && typeof (payload as { filename: unknown }).filename === "string"
        ? (payload as { filename: string }).filename
        : file.name;

    onText(text);
    onFilename?.(filename);
  } catch {
    onError("Failed to process file. Please try again.");
  } finally {
    onLoading?.(false);
  }
}

/**
 * Drag-and-drop handler. Wire to the drop zone's onDrop.
 *
 * Reads the first file from the drop event and routes it through
 * handleFileUpload. Ignores the rest if multiple files are dropped.
 */
export function handleDrop(
  event: React.DragEvent<HTMLElement>,
  callbacks: FileUploadCallbacks,
): void {
  event.preventDefault();
  event.stopPropagation();
  const files = event.dataTransfer?.files;
  if (!files || files.length === 0) return;
  const file = files[0];
  void handleFileUpload(file, callbacks);
}

/**
 * Drag-over handler. Wire to the drop zone's onDragOver.
 *
 * Required for a drop zone to actually accept drops in the browser.
 */
export function handleDragOver(event: React.DragEvent<HTMLElement>): void {
  event.preventDefault();
  event.stopPropagation();
}
