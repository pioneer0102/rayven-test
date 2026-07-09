export function chunkMarkdown(source: string, content: string): Array<{ id: string; heading: string; text: string }> {
  const sections = content
    .split(/\n(?=#{1,3}\s)/g)
    .map((section) => section.trim())
    .filter(Boolean);

  return sections.map((section, index) => {
    const headingMatch = section.match(/^#{1,3}\s+(.+)$/m);
    const heading = headingMatch?.[1]?.trim() ?? `Section ${index + 1}`;
    const text = section.slice(0, 1800);
    return {
      id: `${source}::${index}`,
      heading,
      text,
    };
  });
}
