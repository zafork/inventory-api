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
				authorization: false, // We'll handle authorization in services hooks if needed, or enable here if we want global RBAC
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
		/**
		 * Authenticate the request. It check the `Authorization` token value in the request header.
		 * Check the token value & resolve the user by the token.
		 * The resolved user will be available in `ctx.meta.user`
		 */
		async authenticate(
			ctx: Context,
			route: Route,
			req: IncomingRequest,
		): Promise<Record<string, unknown> | null> {
			// Read the token from header
			const auth = req.headers.authorization;

			if (auth && auth.startsWith("Bearer ")) {
				const token = auth.slice(7);

				// Verify token
				try {
					const user = await ctx.call("auth.resolveToken", { token });
					if (user) {
						return user as Record<string, unknown>;
					}
				} catch (err) {
					// Token invalid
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
