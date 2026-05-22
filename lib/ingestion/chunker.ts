import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

export async function semanticChunkText(text: string) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 3200,
    chunkOverlap: 320,
    separators: ["\n\n", "\n", ". ", "? ", "! ", "; ", ", ", " "]
  });

  const chunks = await splitter.splitText(text);
  return chunks
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length >= 80)
    .slice(0, 2_000);
}
