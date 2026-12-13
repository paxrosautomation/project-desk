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
	return send("/extract", {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body,
	});
}

// None of these tests call Claude: every case is rejected before the API call.
describe("POST /extract request checks", () => {
	it("returns 404 for an unknown path", async () => {
		const response = await send("/nope", { method: "POST" });
		expect(response.status).toBe(404);
	});

	it("returns 404 for GET /extract", async () => {
		const response = await send("/extract");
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
