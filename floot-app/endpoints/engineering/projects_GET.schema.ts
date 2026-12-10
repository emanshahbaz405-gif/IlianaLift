import superjson from "superjson";

export type EngineeringProjectListItem = {
  id: string;
  name: string;
  category: string;
  specs: unknown;
  createdAt: string | Date;
  updatedAt: string | Date;
};

export const getEngineeringProjects = async (): Promise<{ projects: EngineeringProjectListItem[] }> => {
  const response = await fetch("/_api/engineering/projects", { credentials: "include" });
  if (!response.ok) {
    const error = superjson.parse<{ message: string }>(await response.text());
    throw new Error(error.message || "Unable to load engineering projects");
  }
  return superjson.parse<{ projects: EngineeringProjectListItem[] }>(await response.text());
};