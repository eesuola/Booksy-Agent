import { Mastra } from "@mastra/core/mastra";
import { PinoLogger } from "@mastra/loggers";
import { LibSQLStore } from "@mastra/libsql";
import { enhancedBooksyAgent } from "./agents/enhacked-booksy-agents";
import { weatherWorkflow } from "./workflows/weather-workflow";
import { weatherAgent } from "./agents/weather-agent";
import {
  toolCallAppropriatenessScorer,
  completenessScorer,
  translationScorer,
} from "./scorers/weather-scorer";
import {
  a2aAgentRoute,
  healthCheckRoute,
  listAgentsRoute,
} from "./routes/a2a-routes";

export const mastra = new Mastra({
  workflows: { weatherWorkflow },
  agents: { weatherAgent, booksyAgent: enhancedBooksyAgent },
  scorers: {
    toolCallAppropriatenessScorer,
    completenessScorer,
    translationScorer,
  },
  server: {
    apiRoutes: [a2aAgentRoute, healthCheckRoute, listAgentsRoute],
  },
  storage: new LibSQLStore({
    url: ":memory:",
  }),
  logger: new PinoLogger({
    name: "Mastra",
    level: "info",
  }),
  telemetry: {
    enabled: false,
  },
  observability: {
    default: { enabled: true },
  },
});

export default enhancedBooksyAgent;
