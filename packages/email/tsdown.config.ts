import { defineConfig } from "tsdown";

export default defineConfig({
	entry: {
		index: "src/index.ts",
		templates: "src/templates/index.ts",
		client: "src/client/index.ts",
	},
	// Output formats
	format: ["esm"],

	// TypeScript settings
	dts: true,
	sourcemap: true,
	clean: true,
	external: ["@react-email/components", "@react-email/render"],
});
