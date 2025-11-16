import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardFooter,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";

export const Route = createFileRoute("/auth/error")({
	component: AuthErrorPage,
	validateSearch: (search: Record<string, unknown>) => {
		return {
			error: (search.error as string) || "unknown_error",
		};
	},
});

const ERROR_MESSAGES: Record<string, { title: string; description: string }> = {
	access_denied: {
		title: "Access Denied",
		description:
			"You cancelled the sign-in process or denied the required permissions. Please try again if you'd like to sign in.",
	},
	server_error: {
		title: "Server Error",
		description:
			"Something went wrong on our end. Please try again in a few moments.",
	},
	temporarily_unavailable: {
		title: "Service Temporarily Unavailable",
		description:
			"The authentication service is temporarily unavailable. Please try again later.",
	},
	invalid_request: {
		title: "Invalid Request",
		description:
			"The authentication request was invalid. Please try signing in again.",
	},
	unknown_error: {
		title: "Authentication Error",
		description:
			"An unexpected error occurred during sign-in. Please try again.",
	},
};

function AuthErrorPage() {
	const navigate = useNavigate();
	const { error } = Route.useSearch();

	console.log("error", error);
	const errorInfo =
		ERROR_MESSAGES[error as string] || ERROR_MESSAGES.unknown_error;

	const handleGoBack = () => {
		navigate({
			to: "/auth/sign-in",
		});
	};

	return (
		<div className="flex min-h-screen items-center justify-center bg-background p-4">
			<Card className="w-full max-w-md">
				<CardHeader className="space-y-3">
					<div className="flex items-center justify-center">
						<div className="rounded-full bg-destructive/10 p-3">
							<AlertCircle className="h-6 w-6 text-destructive" />
						</div>
					</div>
					<CardTitle className="text-center text-2xl">
						{errorInfo.title}
					</CardTitle>
					<CardDescription className="text-center">
						{errorInfo.description}
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="rounded-lg bg-muted p-3 text-muted-foreground text-sm">
						<p className="font-mono">Error code: {error}</p>
					</div>
				</CardContent>
				<CardFooter className="flex flex-col gap-2">
					<Button onClick={handleGoBack} className="w-full">
						Back to Sign In
					</Button>
				</CardFooter>
			</Card>
		</div>
	);
}
