/** Path to a file in /public, including the sub-folder when hosted on GitHub Pages. */
export const asset = (path: string) => (process.env.NEXT_PUBLIC_BASE_PATH ?? "") + path;
