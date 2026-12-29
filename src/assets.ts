// The standard build loads ordinary static files. The portable HTML supplies
// a URL resolver backed by its own embedded images, fonts and recordings.
declare global {
  interface Window {
    cloverFile?: (path: string) => string
  }
}
const base = new URL('./public/', document.baseURI)
export const asset = (path: string) => window.cloverFile?.(path) ?? new URL(path, base).href
