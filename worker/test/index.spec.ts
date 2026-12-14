import { env, createExecutionContext, waitOnExecutionContext } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

// A correctly-typed `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

// Send a request to the Worker and wait for it to finish.
async function send(path: string, init?: RequestInit): Promise<Response> {
	const request = new IncomingRequest(`http://example.com${path}`, init);
	const ctx = createExecutionContext();
	const response = await worker.fetch(request, env, ctx);
	await waitOnExecutionContext(ctx);
	return response;
}

function postNotes(body: string): Promise<Response> {
	return send("/api/extract", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body,
	});
}

// None of these tests call Claude: every case is rejected before the API call.
describe("POST /api/extract request checks", () => {
	it("returns 404 for an unknown path", async () => {
		const response = await send("/api/nope", { method: "POST" });
		expect(response.status).toBe(404);
	});

	it("returns 404 for GET /api/extract", async () => {
		const response = await send("/api/extract");
		expect(response.status).toBe(404);
	});

	it("returns 400 when the body is not valid JSON", async () => {
		const response = await postNotes("not json");
		expect(response.status).toBe(400);
	});

	it("returns 400 when notes are missing or blank", async () => {
		expect((await postNotes(JSON.stringify({}))).status).toBe(400);
		expect((await postNotes(JSON.stringify({ notes: "   " }))).status).toBe(400);
		expect((await postNotes(JSON.stringify({ notes: 42 }))).status).toBe(400);
	});

	it("returns 413 when the notes are too long", async () => {
		const response = await postNotes(JSON.stringify({ notes: "a".repeat(20001) }));
		expect(response.status).toBe(413);
		const data = (await response.json()) as { error: string };
		expect(data.error).toContain("too long");
	});
});

function postAsk(body: unknown): Promise<Response> {
	return send("/api/ask", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: typeof body === "string" ? body : JSON.stringify(body),
	});
}

// Same rule: every case is rejected before the Claude call.
describe("POST /api/ask request checks", () => {
	const notes = "Sam will send the survey by Friday.";

	it("returns 400 when the body is not valid JSON", async () => {
		expect((await postAsk("not json")).status).toBe(400);
	});

	it("returns 400 when notes or question are missing or blank", async () => {
		expect((await postAsk({ question: "Who sends the survey?" })).status).toBe(400);
		expect((await postAsk({ notes })).status).toBe(400);
		expect((await postAsk({ notes, question: "   " })).status).toBe(400);
	});

	it("returns 400 when history is malformed", async () => {
		expect((await postAsk({ notes, question: "Who?", history: "hi" })).status).toBe(400);
		expect(
			(await postAsk({ notes, question: "Who?", history: [{ role: "system", content: "x" }] })).status,
		).toBe(400);
	});

	it("returns 413 when the question is too long", async () => {
		const response = await postAsk({ notes, question: "a".repeat(1001) });
		expect(response.status).toBe(413);
	});
});
