import { expect, it } from "vite-plus/test";
import { authenticateMcpRequest } from "../src/auth.ts";

it("allows MCP requests with the configured bearer token", () => {
	const request = new Request("https://example.com/mcp", {
		headers: {
			Authorization: "Bearer test-token",
		},
	});

	expect(authenticateMcpRequest(request, "test-token")).toBeNull();
});

it.each([
	["missing", null],
	["incorrect", "Bearer wrong-token"],
])("rejects MCP requests with %s authorization", (_description, authorization) => {
	const headers = new Headers();
	if (authorization) {
		headers.set("Authorization", authorization);
	}

	const request = new Request("https://example.com/mcp", { headers });
	const response = authenticateMcpRequest(request, "test-token");

	expect(response?.status).toBe(401);
	expect(response?.headers.get("WWW-Authenticate")).toBe("Bearer");
});

it("rejects MCP requests when the bearer token is not configured", () => {
	const request = new Request("https://example.com/mcp", {
		headers: {
			Authorization: "Bearer test-token",
		},
	});

	expect(authenticateMcpRequest(request, undefined)?.status).toBe(401);
});

it("does not require bearer authentication for non-MCP paths", () => {
	const request = new Request("https://example.com/");

	expect(authenticateMcpRequest(request, undefined)).toBeNull();
});
