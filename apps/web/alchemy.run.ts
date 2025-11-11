import alchemy from "alchemy";
import { TanStackStart } from "alchemy/cloudflare";
import { env } from "./config/env";

console.log("Starting Alchemy...", env);

const app = await alchemy("tanstack-convex-hackaton", {
	password: env.ALCHEMY_PASSWORD,
});

export const web = await TanStackStart("web", {
	bindings: {
		VITE_CONVEX_URL: alchemy.secret(env.VITE_CONVEX_URL),
		VITE_CONVEX_SITE_URL: alchemy.secret(env.VITE_CONVEX_SITE_URL),
	},
	dev: {
		command: "pnpm run dev",
	},
});

console.log(`Web    -> ${web.url}`);

await app.finalize();
