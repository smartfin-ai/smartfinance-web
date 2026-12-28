/** Storage shows a PDF in the page unless the link asks for a file. An empty value keeps the file's own name. */
export function reportFileUrl(signedUrl: string) {
  const url = new URL(signedUrl);
  url.searchParams.set("download", "");
  return url.toString();
}
