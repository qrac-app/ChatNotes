import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/api/auth/error")({
	validateSearch: (search: Record<string, unknown>) => {
		return {
			error: (search.error as string) || "unknown_error",
		};
	},
	beforeLoad: ({ search }) => {
		// Redirect to the custom auth error page with the error parameter
		throw redirect({
			to: "/auth/error",
			search: {
				error: search.error,
			},
		});
	},
});
