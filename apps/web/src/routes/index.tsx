import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import {
	Authenticated,
	AuthLoading,
	Unauthenticated,
	useMutation,
	useQuery,
} from "convex/react";
import { useEffect, useState } from "react";
import { ChannelChat } from "@/components/channel-chat";
import { ChannelsSidebar } from "@/components/channels-sidebar";
import SignInForm from "@/components/sign-in-form";
import SignUpForm from "@/components/sign-up-form";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const Route = createFileRoute("/")({
	component: HomeComponent,
});

function HomeComponent() {
	const navigate = useNavigate();
	const [selectedChannelId, setSelectedChannelId] =
		useState<Id<"groups"> | null>(null);
	const createGroup = useMutation(api.groups.create);
	const currentProfile = useQuery(api.profiles.getCurrentProfile);

	// Cleanup pointer-events when component unmounts (navigating away from "/")
	useEffect(() => {
		return () => {
			// Reset body pointer-events when leaving the home page
			document.body.style.pointerEvents = "";
		};
	}, []);

	// Redirect to profile settings if user doesn't have a profile
	useEffect(() => {
		if (
			currentProfile !== undefined &&
			currentProfile !== null &&
			"_isTemporary" in currentProfile
		) {
			navigate({
				to: "/settings/profile",
			});
		}
	}, [currentProfile, navigate]);

	// Redirect to profile settings if account is suspended
	useEffect(() => {
		if (
			currentProfile !== undefined &&
			currentProfile !== null &&
			!("_isTemporary" in currentProfile) &&
			"suspendedAt" in currentProfile &&
			currentProfile.suspendedAt !== undefined
		) {
			navigate({
				to: "/settings/profile",
			});
		}
	}, [currentProfile, navigate]);

	const handleCreateChannel = async (data: {
		name: string;
		description?: string;
	}) => {
		try {
			const newGroup = await createGroup({
				name: data.name,
				description: data.description,
				type: "group",
			});
			// Select the new channel
			if (newGroup) {
				setSelectedChannelId(newGroup._id);
			}
		} catch (error) {
			console.error("Failed to create channel:", error);
			throw error;
		}
	};

	// Show loading while checking profile or redirecting
	if (currentProfile === undefined) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Loading...</p>
			</div>
		);
	}

	// If user has temporary profile, redirect will happen via useEffect
	// Show loading during redirect
	if (currentProfile && "_isTemporary" in currentProfile) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Redirecting to profile setup...</p>
			</div>
		);
	}

	// If account is suspended, redirect will happen via useEffect
	// Show loading during redirect
	if (
		currentProfile &&
		!("_isTemporary" in currentProfile) &&
		"suspendedAt" in currentProfile &&
		currentProfile.suspendedAt !== undefined
	) {
		return (
			<div className="flex h-full items-center justify-center">
				<p className="text-muted-foreground">Redirecting...</p>
			</div>
		);
	}

	return (
		<>
			<Authenticated>
				<SidebarProvider>
					<MainContent
						selectedChannelId={selectedChannelId}
						setSelectedChannelId={setSelectedChannelId}
						onCreateChannel={handleCreateChannel}
					/>
				</SidebarProvider>
			</Authenticated>
			<Unauthenticated>
				<AuthPage />
			</Unauthenticated>
			<AuthLoading>
				<div className="flex h-full items-center justify-center">
					<p>Loading...</p>
				</div>
			</AuthLoading>
		</>
	);
}

function MainContent({
	selectedChannelId,
	setSelectedChannelId,
	onCreateChannel,
}: {
	selectedChannelId: Id<"groups"> | null;
	setSelectedChannelId: (id: Id<"groups"> | null) => void;
	onCreateChannel: (data: {
		name: string;
		description?: string;
	}) => Promise<void>;
}) {
	return (
		<>
			<ChannelsSidebar
				selectedChannelId={selectedChannelId}
				onChannelSelect={setSelectedChannelId}
				onCreateChannel={onCreateChannel}
			/>
			<SidebarInset className="flex h-[calc(100vh)] flex-col overflow-hidden">
				{/* Main Content Area */}
				<div className="flex-1 overflow-hidden">
					{selectedChannelId ? (
						<ChannelChat
							channelId={selectedChannelId}
							onBack={() => setSelectedChannelId(null)}
						/>
					) : (
						// Empty state - hidden on mobile, shown on desktop
						<div className="hidden h-full items-center justify-center md:flex">
							<div className="text-center">
								<h2 className="mb-2 font-semibold text-foreground text-xl">
									Select a channel
								</h2>
								<p className="text-muted-foreground">
									Choose a channel from the sidebar to start chatting
								</p>
							</div>
						</div>
					)}
				</div>
			</SidebarInset>
		</>
	);
}

function AuthPage() {
	const [showSignUp, setShowSignUp] = useState(false);

	return (
		<div className="flex h-full items-center justify-center p-4">
			{showSignUp ? (
				<SignUpForm onSwitchToSignIn={() => setShowSignUp(false)} />
			) : (
				<SignInForm onSwitchToSignUp={() => setShowSignUp(true)} />
			)}
		</div>
	);
}
