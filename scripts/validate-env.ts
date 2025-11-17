// scripts/validate-env.ts

import z from "zod";
import { envSchema as webEnvSchema } from "../apps/web/config/env";
import { envSchema as backendEnvSchema } from "../packages/backend/convex/env";

// Variables requeridas del pipeline de producción
const pipelineRequiredVars = {
	// Frontend
	VITE_CONVEX_URL: "url",
	VITE_CONVEX_SITE_URL: "url",
	ALCHEMY_PASSWORD: "string",
	CLOUDFLARE_API_TOKEN: "string",
	CLOUDFLARE_ACCOUNT_ID: "string",
	VITE_SENTRY_DSN: "url",
	SENTRY_DSN: "url",
	// Backend
	CONVEX_DEPLOY_KEY: "string",
	RESEND_API_KEY: "string",
	// Backend Convex (runtime)
	SITE_URL: "url",
} as const;

interface ValidationResult {
	success: boolean;
	errors: string[];
	warnings: string[];
}

function validateEnvVars(): ValidationResult {
	const errors: string[] = [];
	const warnings: string[] = [];

	// Validar variables del frontend
	try {
		const frontendEnv = {
			VITE_CONVEX_URL: process.env.VITE_CONVEX_URL,
			VITE_CONVEX_SITE_URL: process.env.VITE_CONVEX_SITE_URL,
			ALCHEMY_PASSWORD: process.env.ALCHEMY_PASSWORD,
			ENVIRONMENT:
				(process.env.ENVIRONMENT as "development" | "production") ||
				"development",
			CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN,
			CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID,
			VITE_SENTRY_DSN: process.env.VITE_SENTRY_DSN,
			SENTRY_DSN: process.env.SENTRY_DSN,
		};

		webEnvSchema.parse(frontendEnv);
	} catch (error) {
		if (error instanceof z.ZodError) {
			error.issues.forEach((err) => {
				errors.push(`Frontend: ${err.path.join(".")} - ${err.message}`);
			});
		} else {
			errors.push(`Frontend validation error: ${String(error)}`);
		}
	}

	// Validar variables del backend
	try {
		const backendEnv = {
			SITE_URL: process.env.SITE_URL,
			CONVEX_SITE_URL: process.env.CONVEX_SITE_URL,
			GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
			GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
			RESEND_API_KEY: process.env.RESEND_API_KEY,
		};

		backendEnvSchema.parse(backendEnv);
	} catch (error) {
		if (error instanceof z.ZodError) {
			error.issues.forEach((err) => {
				errors.push(`Backend: ${err.path.join(".")} - ${err.message}`);
			});
		} else {
			errors.push(`Backend validation error: ${String(error)}`);
		}
	}

	// Validar variables requeridas del pipeline
	for (const [varName, varType] of Object.entries(pipelineRequiredVars)) {
		const value = process.env[varName];
		if (!value || (typeof value === "string" && value.trim() === "")) {
			errors.push(`Pipeline: ${varName} is required but not set`);
		} else if (
			varType === "url" &&
			typeof value === "string" &&
			!isValidUrl(value)
		) {
			errors.push(`Pipeline: ${varName} must be a valid URL`);
		}
	}

	// Advertencias para variables opcionales pero recomendadas
	if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
		warnings.push(
			"Google OAuth is not configured (GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET)",
		);
	}

	return {
		success: errors.length === 0,
		errors,
		warnings,
	};
}

function isValidUrl(urlString: string): boolean {
	try {
		new URL(urlString);
		return true;
	} catch {
		return false;
	}
}

// Ejecutar validación
const result = validateEnvVars();

console.log("\n🔍 Validating environment variables...\n");

if (result.errors.length > 0) {
	console.error("❌ Validation failed:\n");
	result.errors.forEach((error) => {
		console.error(`  - ${error}`);
	});
	console.error("\n");
	process.exit(1);
}

if (result.warnings.length > 0) {
	console.warn("⚠️  Warnings:\n");
	result.warnings.forEach((warning) => {
		console.warn(`  - ${warning}`);
	});
	console.warn("\n");
}

console.log("✅ All required environment variables are configured!\n");
process.exit(0);
