import { createServerFn } from "@tanstack/react-start";
import { recommendationInput } from "./recommendations-logic";

export const getRecommendations = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => recommendationInput.parse(data))
  .handler(async ({ data }) => {
    const { recommendFromCatalog } = await import("./recommendations.server");
    return recommendFromCatalog(data.needs);
  });