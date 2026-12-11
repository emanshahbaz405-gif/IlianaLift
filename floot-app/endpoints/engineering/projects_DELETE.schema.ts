import { z } from "zod";
import superjson from "superjson";

const schema = z.object({ projectId: z.string().uuid() });

export const postDeleteEngineeringProject = async (projectId: string): Promise<{ deleted: boolean; projectId: string }> => {
  const input = schema.parse({ projectId });
  const response = await fetch("/_api/engineering/projects", {
    method: "DELETE",
    body: superjson.stringify(input),
    credentials: "include",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const error = superjson.parse<{ message: string }>(await response.text());
    throw new Error(error.message || "Unable to delete engineering project");
  }
  return superjson.parse<{ deleted: boolean; projectId: string }>(await response.text());
};
