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

// Notes longer than this are rejected before we spend money calling Claude.
const MAX_NOTES_LENGTH = 20000;

function jsonError(message: string, status: number): Response {
	return Response.json({ error: message }, { status });
}

// Pull the notes out of the request body. Returns "" if the body is not what we expect.
function readNotes(body: unknown): string {
	if (typeof body !== "object" || body === null) return "";
	const notes = (body as { notes?: unknown }).notes;
	return typeof notes === "string" ? notes.trim() : "";
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const url = new URL(request.url);

		if (request.method !== "POST" || url.pathname !== "/extract") {
			return new Response("Not found", { status: 404 });
		}

		let body: unknown;
		try {
			body = await request.json();
		} catch {
			return jsonError("The request body must be valid JSON.", 400);
		}

		const notes = readNotes(body);
		if (!notes) {
			return jsonError("Please include some notes to extract from.", 400);
		}
		if (notes.length > MAX_NOTES_LENGTH) {
			return jsonError(`Notes are too long. Keep them under ${MAX_NOTES_LENGTH} characters.`, 413);
		}

		try {
			const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

			const response = await client.beta.messages.parse({
				model: "claude-sonnet-5-5",
				max_tokens: 16000,
				betas: ["server-side-fallback-2026-07-01"],
				fallbacks: "default",
				system: SYSTEM_PROMPT,
				messages: [{ role: "user", content: notes }],
				output_config: { format: zodOutputFormat(ExtractionSchema) },
			});

			if (response.stop_reason === "refusal" || !response.parsed_output) {
				return jsonError("Could not extract from these notes", 502);
			}

			return Response.json(response.parsed_output);
		} catch (err) {
			// Log the real error for us (visible in Worker logs); send the user a safe message.
			console.error("Claude request failed", err);
			return jsonError("The AI service is unavailable right now. Please try again.", 502);
		}
	},
} satisfies ExportedHandler<Env>;