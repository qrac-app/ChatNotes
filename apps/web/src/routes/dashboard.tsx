import { createFileRoute, Link } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import {
	Authenticated,
	AuthLoading,
	Unauthenticated,
	useMutation,
	useQuery,
} from "convex/react";
import { useState } from "react";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import UserMenu from "@/components/user-menu";

export const Route = createFileRoute("/dashboard")({
	component: RouteComponent,
});

function RouteComponent() {
	// Default to showing signup form
	const [showSignIn, setShowSignIn] = useState(false);
	const [newChannelName, setNewChannelName] = useState("");
	// Only query groups when authenticated - useQuery will handle null gracefully
	const groups = useQuery(api.groups.list);
	const createGroup = useMutation(api.groups.create);

	const handleCreateChannel = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!newChannelName.trim()) return;

		try {
			await createGroup({
				name: newChannelName.trim(),
				type: "group",
				isPrivate: false,
			});
			setNewChannelName("");
		} catch (error) {
			console.error("Failed to create channel:", error);
		}
	};

	return (
		<>
			<Authenticated>
				<div className="container mx-auto max-w-4xl p-4">
					<div className="mb-6 flex items-center justify-between">
						<h1 className="font-bold text-3xl">Channels</h1>
						<UserMenu />
					</div>

					{/* Create Channel Form */}
					<div className="mb-6 rounded-lg border p-4">
						<h2 className="mb-3 font-semibold text-lg">Create New Channel</h2>
						<form onSubmit={handleCreateChannel} className="flex gap-2">
							<Input
								type="text"
								value={newChannelName}
								onChange={(e) => setNewChannelName(e.target.value)}
								placeholder="Channel name..."
								className="flex-1"
							/>
							<Button type="submit" disabled={!newChannelName.trim()}>
								Create
							</Button>
						</form>
					</div>

					{/* Channels List */}
					<div className="space-y-2">
						<h2 className="mb-3 font-semibold text-lg">Your Channels</h2>
						{groups === undefined ? (
							<div className="text-muted-foreground">Loading channels...</div>
						) : groups === null ? (
							<div className="text-muted-foreground">
								Unable to load channels. Please try refreshing.
							</div>
						) : groups.length === 0 ? (
							<div className="text-muted-foreground">
								No channels yet. Create one above!
							</div>
						) : (
							<div className="grid gap-2">
								{groups.map((group) => (
									<Link
										key={group._id}
										to="/channels/$channelId"
										params={{ channelId: group._id as string }}
									>
										<div className="rounded-lg border bg-card p-4 transition-colors hover:bg-accent">
											<div className="font-semibold">{group.name}</div>
											{group.description && (
												<div className="text-muted-foreground text-sm">
													{group.description}
												</div>
											)}
											<div className="mt-1 text-muted-foreground text-xs">
												{group.type} • {group.messageCount ?? 0} messages
											</div>
										</div>
									</Link>
								))}
							</div>
						)}
					</div>
				</div>
			</Authenticated>
			<Unauthenticated>
				<div className="container mx-auto max-w-md p-4">
					<div className="mb-6 text-center">
						<h1 className="font-bold text-3xl">Welcome</h1>
						<p className="mt-2 text-muted-foreground">
							Sign in or create an account to get started
						</p>
					</div>
					{showSignIn ? (
						<SignInForm onSwitchToSignUp={() => setShowSignIn(false)} />
					) : (
						<SignUpForm onSwitchToSignIn={() => setShowSignIn(true)} />
					)}
				</div>
			</Unauthenticated>
			<AuthLoading>
				<div>Loading...</div>
			</AuthLoading>
		</>
	);
}
