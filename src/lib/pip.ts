export interface DocumentPictureInPictureAPI {
  requestWindow: (options?: { width?: number; height?: number }) => Promise<Window>;
  readonly window: Window | null;
}

declare global {
  interface Window {
    documentPictureInPicture?: DocumentPictureInPictureAPI;
  }
}

export function isDocumentPipSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(
    window.documentPictureInPicture &&
      typeof window.documentPictureInPicture.requestWindow === 'function'
  );
}

export function copyStylesToPipWindow(targetWindow: Window): void {
  const sourceDoc = document;
  const targetDoc = targetWindow.document;

  // Mirror dark mode class
  if (sourceDoc.documentElement.classList.contains('dark')) {
    targetDoc.documentElement.classList.add('dark');
  } else {
    targetDoc.documentElement.classList.remove('dark');
  }

  Array.from(sourceDoc.styleSheets).forEach((sheet) => {
    try {
      const rules = Array.from(sheet.cssRules)
        .map((rule) => rule.cssText)
        .join('\n');
      const style = targetDoc.createElement('style');
      style.textContent = rules;
      targetDoc.head.appendChild(style);
    } catch {
      if (sheet.href) {
        const link = targetDoc.createElement('link');
        link.rel = 'stylesheet';
        link.href = sheet.href;
        targetDoc.head.appendChild(link);
      }
    }
  });
}
