import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { z } from "zod";
import { authenticateMcpRequest } from "./auth.ts";

type DiscogsSearchResponse = {
	results?: Array<{
		id: number;
		type?: string;
		title?: string;
		year?: string;
		country?: string;
		label?: Array<string>;
		uri?: string;
	}>;
	pagination?: {
		pages?: number;
		items?: number;
	};
};

function createServer() {
	const server = new McpServer({
		name: "discogs-mcp",
		version: "0.1.0",
	});

	server.registerTool(
		"ping",
		{
			description: "Kontrollib Discogs MCP serveri töökorras olekut.",
			inputSchema: {},
		},
		async () => ({
			content: [
				{
					type: "text" as const,
					text: "Discogs MCP server töötab.",
				},
			],
		}),
	);

	server.registerTool(
		"discogs_search_catalog",
		{
			description: "Otsib Discogsi avalikust muusikakataloogist artiste, albumeid ja väljalaskeid.",
			inputSchema: {
				query: z.string().min(1).max(200),
				type: z.enum(["release", "master", "artist", "label"]).optional(),
			},
		},
		async ({ query, type }) => {
			const params = new URLSearchParams({ q: query });

			if (type) {
				params.set("type", type);
			}

			const response = await fetch(`https://api.discogs.com/database/search?${params.toString()}`, {
				headers: {
					"User-Agent": "DiscogsMCP/0.1.0",
					Accept: "application/vnd.discogs.v2.plaintext+json",
					Authorization: `Discogs token=${env.DISCOGS_TOKEN}`,
				},
			});

			if (!response.ok) {
				return {
					content: [
						{
							type: "text" as const,
							text: `Discogs API viga: HTTP ${response.status}`,
						},
					],
					isError: true,
				};
			}

			const data = await response.json<DiscogsSearchResponse>();

			return {
				content: [
					{
						type: "text" as const,
						text: JSON.stringify(
							{
								pagination: data.pagination,
								results: (data.results ?? []).slice(0, 20).map((item) => ({
									id: item.id,
									type: item.type,
									title: item.title,
									year: item.year,
									country: item.country,
									label: item.label,
									uri: item.uri,
								})),
							},
							null,
							2,
						),
					},
				],
			};
		},
	);

	return server;
}

const handler = createMcpHandler(createServer, { route: "/mcp" });

export default {
	fetch(request: Request, workerEnv: Env, ctx: ExecutionContext) {
		const unauthorizedResponse = authenticateMcpRequest(request, workerEnv.MCP_BEARER_TOKEN);
		if (unauthorizedResponse) {
			return unauthorizedResponse;
		}

		return handler(request, workerEnv, ctx);
	},
} satisfies ExportedHandler<Env>;
