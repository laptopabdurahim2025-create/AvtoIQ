export interface PublicOption {
  id: string;
  text: string;
}

export function parseOptions(optionsJson: string): PublicOption[] {
  try {
    return JSON.parse(optionsJson) as PublicOption[];
  } catch {
    return [];
  }
}

export function serializePublicQuestion(q: {
  id: number;
  categoryId: number;
  question: string;
  optionsJson: string;
  image: string | null;
  sourceReference: string | null;
  category?: { id: number; name: string; slug: string };
}) {
  return {
    id: q.id,
    categoryId: q.categoryId,
    category: q.category ?? undefined,
    question: q.question,
    options: parseOptions(q.optionsJson),
    image: q.image,
    sourceReference: q.sourceReference,
  };
}
