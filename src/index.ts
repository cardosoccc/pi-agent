import { Agent, type AgentTool } from "@mariozechner/pi-agent-core";
import { Type, getModel } from "@mariozechner/pi-ai";

// --- Tool Parameter Schemas ---

const getTimeParams = Type.Object({
  timezone: Type.Optional(
    Type.String({
      description:
        'IANA timezone (e.g., "America/New_York", "Europe/London", "Asia/Tokyo"). Defaults to UTC.',
    })
  ),
});

const calculateParams = Type.Object({
  expression: Type.String({
    description:
      'A mathematical expression to evaluate (e.g., "2 + 2", "Math.sqrt(144)", "3 ** 4")',
  }),
});

const randomNumberParams = Type.Object({
  min: Type.Number({ description: "Minimum value (inclusive)", default: 1 }),
  max: Type.Number({ description: "Maximum value (inclusive)", default: 100 }),
});

// --- Tool Definitions ---

const getTimeTool: AgentTool<typeof getTimeParams> = {
  name: "get_time",
  label: "Get Time",
  description: "Get the current date and time, optionally in a specific timezone",
  parameters: getTimeParams,
  execute: async (_toolCallId, params) => {
    const tz = params.timezone || "UTC";
    const now = new Date().toLocaleString("en-US", {
      timeZone: tz,
      dateStyle: "full",
      timeStyle: "long",
    });
    return {
      content: [{ type: "text" as const, text: `Current time in ${tz}: ${now}` }],
      details: {},
    };
  },
};

const calculateTool: AgentTool<typeof calculateParams> = {
  name: "calculate",
  label: "Calculate",
  description:
    "Evaluate a mathematical expression and return the result. Supports basic arithmetic (+, -, *, /, %, **) and Math functions.",
  parameters: calculateParams,
  execute: async (_toolCallId, params) => {
    const sanitized = params.expression.replace(/[^0-9+\-*/%()., Math\w]/g, "");
    try {
      const result = new Function(`"use strict"; return (${sanitized})`)();
      return {
        content: [
          { type: "text" as const, text: `${params.expression} = ${result}` },
        ],
        details: {},
      };
    } catch {
      throw new Error(`Failed to evaluate expression: ${params.expression}`);
    }
  },
};

const randomNumberTool: AgentTool<typeof randomNumberParams> = {
  name: "random_number",
  label: "Random Number",
  description: "Generate a random integer between min and max (inclusive)",
  parameters: randomNumberParams,
  execute: async (_toolCallId, params) => {
    const min = Math.ceil(params.min);
    const max = Math.floor(params.max);
    const result = Math.floor(Math.random() * (max - min + 1)) + min;
    return {
      content: [
        { type: "text" as const, text: `Random number between ${min} and ${max}: ${result}` },
      ],
      details: {},
    };
  },
};

// --- Agent Setup ---

const model = getModel("anthropic", "claude-sonnet-4-20250514");

const agent = new Agent({
  initialState: {
    systemPrompt: [
      "You are a friendly and helpful assistant powered by Claude via the Pi framework.",
      "You have access to tools for getting the current time, doing math calculations, and generating random numbers.",
      "Use your tools when the user asks for information they can provide.",
      "Be concise and helpful in your responses.",
    ].join("\n"),
    model,
    tools: [getTimeTool, calculateTool, randomNumberTool],
  },
});

// --- Event Handling ---

agent.subscribe((event) => {
  switch (event.type) {
    case "agent_start":
      break;

    case "message_update":
      if (event.assistantMessageEvent.type === "text_delta") {
        process.stdout.write(event.assistantMessageEvent.delta);
      }
      break;

    case "message_end":
      if ("role" in event.message && event.message.role === "assistant") {
        process.stdout.write("\n");
      }
      break;

    case "tool_execution_start":
      console.log(`\n[Using tool: ${event.toolName}]`);
      break;

    case "tool_execution_end":
      break;

    case "agent_end":
      break;
  }
});

// --- Interactive REPL ---

async function main() {
  console.log("Pi Agent (Claude) - Interactive Mode");
  console.log('Type your message and press Enter. Type "exit" to quit.\n');

  const readline = await import("node:readline");
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const askQuestion = (): void => {
    rl.question("You: ", async (input: string) => {
      const trimmed = input.trim();
      if (!trimmed) {
        askQuestion();
        return;
      }
      if (trimmed.toLowerCase() === "exit") {
        console.log("Goodbye!");
        rl.close();
        process.exit(0);
      }

      process.stdout.write("\nAssistant: ");
      try {
        await agent.prompt(trimmed);
      } catch (err) {
        console.error(
          `\nError: ${err instanceof Error ? err.message : String(err)}`
        );
      }
      console.log();
      askQuestion();
    });
  };

  askQuestion();
}

main();
