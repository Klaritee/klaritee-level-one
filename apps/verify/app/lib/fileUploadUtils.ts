// @ts-nocheck

interface FileUploadCallbacks {
  setText: (v: string) => void;
  setUploading: (v: string | null) => void;
  setFilename: (v: string | null) => void;
  setError: (v: string | null) => void;
  resetAnalysis: () => void;
}

export async function handleFileUpload(
  file: File,
  callbacks: FileUploadCallbacks,
) {
  const { setText, setUploading, setFilename, setError, resetAnalysis } = callbacks;

  const name = file.name.toLowerCase();
  const validTypes = [".pdf", ".docx", ".doc", ".txt", ".md"];
  if (!validTypes.some(ext => name.endsWith(ext))) {
    setError("Unsupported file type. Please upload a .pdf, .docx, or .txt file.");
    return;
  }

  if (file.size > 10 * 1024 * 1024) {
    setError("File too large. Maximum size is 10MB.");
    return;
  }

  setUploading(file.name);
  setError(null);

  try {
    const formData = new FormData();
    formData.append("file", file);

    const res = await fetch("/api/extract-text", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (!res.ok || data.error) {
      setError(data.error || "Failed to extract text from file.");
      setUploading(null);
      return;
    }

    setText(data.text);
    setFilename(file.name);
    setUploading(null);
    resetAnalysis();
  } catch (err) {
    setError("Failed to process file. Please try again.");
    setUploading(null);
  }
}

export function handleDrop(
  e: React.DragEvent,
  uploadFn: (file: File) => void,
) {
  e.preventDefault();
  e.stopPropagation();
  const file = e.dataTransfer.files?.[0];
  if (file) uploadFn(file);
}

export function handleDragOver(e: React.DragEvent) {
  e.preventDefault();
  e.stopPropagation();
}
