export function authenticateMcpRequest(
	request: Request,
	bearerToken: string | undefined,
): Response | null {
	if (new URL(request.url).pathname !== "/mcp") {
		return null;
	}

	if (bearerToken && request.headers.get("Authorization") === `Bearer ${bearerToken}`) {
		return null;
	}

	return new Response("Unauthorized", {
		status: 401,
		headers: {
			"WWW-Authenticate": "Bearer",
		},
	});
}
