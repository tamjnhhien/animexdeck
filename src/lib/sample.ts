import { z } from "zod";
import sample from "../../fixtures/animexdeck-sample.json";
import { collectionSchema, importRowSchema } from "./schemas";

/** The seed library. The same file works in Settings → Import, so it goes through the same validation. */
export function readSample() {
  const { items, collections } = z
    .object({
      items: z.array(z.object({ collections: z.array(z.string()), daysSinceUpdate: z.number().int().min(0) }).loose()),
      collections: z.array(collectionSchema),
    })
    .parse(sample);
  return {
    collections,
    items: items.map(({ collections: names, daysSinceUpdate, ...item }) => ({
      ...importRowSchema.parse({ item, collections: names }),
      daysSinceUpdate,
    })),
  };
}
