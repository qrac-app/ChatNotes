import { ConvexQueryClient } from "@convex-dev/react-query";
import { QueryClient } from "@tanstack/react-query";
import { createRouter as createTanStackRouter } from "@tanstack/react-router";
import { routerWithQueryClient } from "@tanstack/react-router-with-query";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import Loader from "./components/loader";
import { routeTree } from "./routeTree.gen";
import "./index.css";
import * as Sentry from "@sentry/tanstackstart-react";
import { useEffect } from "react";
import DefaultErrorUI from "./components/default-error-ui";
import ErrorBoundaryFallback from "./components/error-boundary-fallback";

// Check if we're in production mode
const isProduction = import.meta.env.MODE === "production";

// Helper function to safely call Sentry only in production
const captureSentryException = (error: unknown, context?: any) => {
	if (isProduction) {
		Sentry.captureException(error, context);
	} else {
		// Log to console in development for debugging
		console.error("[Development] Error captured:", error, context);
	}
};

export function getRouter() {
	const CONVEX_URL = (import.meta as any).env.VITE_CONVEX_URL!;
	if (!CONVEX_URL) {
		console.error("missing envar VITE_CONVEX_URL");
	}
	const convex = new ConvexReactClient(CONVEX_URL, {
		unsavedChangesWarning: false,
	});

	const convexQueryClient = new ConvexQueryClient(convex);

	const queryClient: QueryClient = new QueryClient({
		defaultOptions: {
			queries: {
				queryKeyHashFn: convexQueryClient.hashFn(),
				queryFn: convexQueryClient.queryFn(),
			},
		},
	});
	convexQueryClient.connect(queryClient);

	const router = routerWithQueryClient(
		createTanStackRouter({
			routeTree,
			defaultPreload: "intent",
			defaultPendingComponent: () => <Loader />,
			defaultNotFoundComponent: () => <div>Not Found</div>,
			context: { queryClient, convexClient: convex, convexQueryClient },
			defaultErrorComponent: ({ error }) => {
				useEffect(() => {
					captureSentryException(error, {
						contexts: {
							router: {
								path: window.location.pathname,
								search: window.location.search,
							},
						},
					});
				}, [error]);

				return (
					<DefaultErrorUI
						errorMessage={
							error instanceof Error
								? error.message
								: "An unexpected error occurred"
						}
					/>
				);
			},
			Wrap: ({ children }) => {
				const content = (
					<ConvexProvider client={convexQueryClient.convexClient}>
						{children}
					</ConvexProvider>
				);

				// Only use Sentry ErrorBoundary in production
				if (isProduction) {
					return (
						<Sentry.ErrorBoundary
							fallback={({ error, resetError }) => (
								<ErrorBoundaryFallback
									errorMessage={
										error instanceof Error ? error.message : "An error occurred"
									}
									resetError={resetError}
								/>
							)}
							beforeCapture={(scope) => {
								scope.setTag("location", "root-error-boundary");
							}}
						>
							{content}
						</Sentry.ErrorBoundary>
					);
				}

				// In development, just return the content without Sentry
				return content;
			},
		}),
		queryClient,
	);

	// Only initialize Sentry in production and on client side
	if (!router.isServer && isProduction) {
		Sentry.init({
			dsn: "https://5c9d92728f76591f8f174e45e8d5a92c@o4509397991161856.ingest.de.sentry.io/4510365257826384",

			// Adds request headers and IP for users, for more info visit:
			// https://docs.sentry.io/platforms/javascript/guides/tanstackstart-react/configuration/options/#sendDefaultPii
			sendDefaultPii: true,
			environment: import.meta.env.MODE,
		});
		console.log("Sentry initialized in production mode");
	} else if (!router.isServer) {
		console.log("Sentry disabled in development mode");
	}
	return router;
}

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof getRouter>;
	}
}
