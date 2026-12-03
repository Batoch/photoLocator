import { readFile } from "node:fs/promises";

export const fixture = async (name: string) => new Blob([await readFile(`tests/fixtures/${name}`)]);
