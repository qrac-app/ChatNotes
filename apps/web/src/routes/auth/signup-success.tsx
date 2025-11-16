import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/auth/signup-success")({
	component: SignupSuccessPage,
	validateSearch: (search: Record<string, unknown>) => {
		return {
			email: (search.email as string) || "",
		};
	},
});

function SignupSuccessPage() {
	const navigate = useNavigate();
	const { email } = Route.useSearch();

	return (
		<div className="flex min-h-screen items-center justify-center bg-background p-4">
			<div className="w-full max-w-md">
				<div className="mx-auto rounded-lg border bg-card p-4 shadow-lg sm:p-8">
					<div className="space-y-6 text-center">
						<div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
							<CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-400" />
						</div>
						<div>
							<h1 className="text-center font-bold text-2xl">
								Your Account Was Created! 🎉
							</h1>
						</div>
						<div className="space-y-3">
							<p className="text-base text-muted-foreground">
								We're excited to have you on board! To start using your account,
								please confirm your email address.
							</p>
							{email && (
								<div className="rounded-lg border bg-muted/50 p-3 sm:p-4">
									<p className="mb-2 text-muted-foreground text-xs sm:text-sm">
										The verification email was sent to:
									</p>
									<div className="flex flex-col items-center justify-center gap-2 sm:flex-row">
										<Mail className="h-4 w-4 shrink-0 text-primary" />
										<strong className="break-all text-center text-foreground text-sm sm:text-base">
											{email}
										</strong>
									</div>
								</div>
							)}
							<p className="pt-2 text-muted-foreground text-sm">
								Check your inbox and click the verification link we just sent
								you. Once verified, you'll have full access to all features!
							</p>
						</div>
						<div className="flex flex-col gap-2">
							<Button
								onClick={() => {
									navigate({
										to: "/auth/sign-in",
									});
								}}
								className="w-full"
								size="lg"
							>
								Go to Sign In
							</Button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
