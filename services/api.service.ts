import type { Context, ServiceSchema } from "moleculer";
import type { ApiSettingsSchema, GatewayResponse, IncomingRequest, Route } from "moleculer-web";
import ApiGateway from "moleculer-web";

interface Meta {
	userAgent?: string | null | undefined;
	user?: object | null | undefined;
}

const ApiService: ServiceSchema<ApiSettingsSchema> = {
	name: "api",
	mixins: [ApiGateway],

	settings: {
		port: process.env.PORT != null ? Number(process.env.PORT) : 3000,
		ip: "0.0.0.0",
		use: [],

		routes: [
			{
				path: "/api",
				whitelist: ["**"],
				use: [],
				mergeParams: true,
				authentication: true,
				authorization: false,
				autoAliases: true,

				aliases: {},

				callOptions: {},

				bodyParsers: {
					json: {
						strict: false,
						limit: "1MB",
					},
					urlencoded: {
						extended: true,
						limit: "1MB",
					},
				},

				mappingPolicy: "all",
				logging: true,
			},
		],

		log4XXResponses: false,
		logRequestParams: "info",
		logResponseData: "info",

		assets: {
			folder: "public",
			options: {},
		},
	},

	methods: {
		async authenticate(
			ctx: Context,
			route: Route,
			req: IncomingRequest,
		): Promise<Record<string, unknown> | null> {
			const auth = req.headers.authorization;

			if (auth && auth.startsWith("Bearer ")) {
				const token = auth.slice(7);

				try {
					const user = await ctx.call("auth.resolveToken", { token });
					if (user) {
						return user as Record<string, unknown>;
					}
				} catch (err) {
				}

				throw new ApiGateway.Errors.UnAuthorizedError(
					ApiGateway.Errors.ERR_INVALID_TOKEN,
					null,
				);
			} else {
				return null;
			}
		},
	},
};

export default ApiService;
