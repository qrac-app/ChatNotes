import { defineConfig } from "tsdown";

export default defineConfig({
	// Entry points for each domain layer
	entry: {
		constants: "src/constants/index.ts",
	},

	// Output formats
	format: ["esm"],

	// Output settings
	outDir: "dist",
	clean: true,
	sourcemap: true,

	// TypeScript settings
	dts: true, // Generate .d.ts files
	// splitting: false, // Keep it simple for a library

	// External dependencies (don't bundle these)
	external: ["zod"],

	// Target environment
	target: "es2022",

	// Bundle settings
	treeshake: true,
	minify: false, // Keep readable for library distribution
});
