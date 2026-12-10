import { z } from "zod";
import superjson from "superjson";

const partSchema = z.object({
  id: z.string().min(1), kind: z.string().min(1), name: z.string(),
  x: z.number(), y: z.number(), z: z.number(), width: z.number(), depth: z.number(), height: z.number(),
  material: z.string(), editable: z.boolean(),
});

export const schema = z.object({
  project: z.object({
    schemaVersion: z.literal(2),
    id: z.string().uuid(),
    name: z.string().trim().min(1).max(180),
    equipmentType: z.enum(["elevator", "escalator"]),
    revision: z.number().int().min(1),
    units: z.literal("mm"),
    parameters: z.record(z.string(), z.unknown()),
    partOverrides: z.record(z.string(), z.unknown()),
    additionalParts: z.array(partSchema),
    updatedAt: z.string(),
  }),
});

export type SaveEngineeringProjectInput = z.infer<typeof schema>;

export const postSaveEngineeringProject = async (input: SaveEngineeringProjectInput): Promise<{ saved: boolean; projectId: string; savedAt: string }> => {
  const validated = schema.parse(input);
  const response = await fetch("/_api/engineering/projects", {
    method: "POST",
    body: superjson.stringify(validated),
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const error = superjson.parse<{ message: string }>(await response.text());
    throw new Error(error.message || "Unable to save engineering project");
  }
  return superjson.parse<{ saved: boolean; projectId: string; savedAt: string }>(await response.text());
};