import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";

// The shape Claude must return. Mirrors ExtractionResult in src/types.ts.
const ExtractionSchema = z.object({
	actionItems: z.array(
		z.object({
			id: z.number(),
			task: z.string(),
			owner: z.string(),
			dueDate: z.string().optional(),
			status: z.enum(["Not started", "In progress", "Done"]),
			priority: z.enum(["High", "Medium", "Low"]),
		}),
	),
	openQuestions: z.array(
		z.object({
			id: z.number(),
			question: z.string(),
			askedBy: z.string(),
		}),
	),
});

const SYSTEM_PROMPT = `You extract action items and open questions from meeting notes.
Only include things that are actually in the notes. Do not invent tasks.
- owner: the person responsible. Use "Unassigned" if nobody is named.
- dueDate: only if the notes mention a deadline. Copy it as written (e.g. "Friday").
- status: "Not started" unless the notes say otherwise.
- priority: judge from urgency in the notes. Use "Medium" if unclear.
- askedBy: who raised the question. Use "Unknown" if not stated.
- Number ids from 1 in each list.`;

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		if (request.method !== "POST" || url.pathname !== "/extract") {
			return new Response("Not found", { status: 404 });
		}

		const body = (await request.json()) as { notes: string };

		const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

		const response = await client.beta.messages.parse({
			model: "claude-sonnet-5-5",
			max_tokens: 16000,
			betas: ["server-side-fallback-2026-07-01"],
			fallbacks: "default",
			system: SYSTEM_PROMPT,
			messages: [{ role: "user", content: body.notes }],
			output_config: { format: zodOutputFormat(ExtractionSchema) },
		});

		if (response.stop_reason === "refusal" || !response.parsed_output) {
			return Response.json({ error: "Could not extract from these notes" }, { status: 502 });
		}

		return Response.json(response.parsed_output);
	},
} satisfies ExportedHandler<Env>;