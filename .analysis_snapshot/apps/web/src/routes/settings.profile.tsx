import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import {
	Authenticated,
	AuthLoading,
	Unauthenticated,
	useMutation,
	useQuery,
} from "convex/react";
import {
	AlertCircle,
	ArrowLeft,
	Check,
	Loader2,
	LogOut,
	X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ProfilePhotoUpload } from "@/components/profile-photo-upload";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

export const Route = createFileRoute("/settings/profile")({
	component: ProfileSettingsPage,
});

function ProfileSettingsPage() {
	return (
		<>
			<Authenticated>
				<ProfileSettings />
			</Authenticated>
			<Unauthenticated>
				<div className="flex h-full items-center justify-center p-4">
					<div className="text-center">
						<h2 className="mb-2 font-semibold text-xl">
							Authentication Required
						</h2>
						<p className="mb-4 text-muted-foreground">
							Please sign in or sign up to access profile settings
						</p>
						<Link to="/">
							<Button>Sign In / Sign Up</Button>
						</Link>
					</div>
				</div>
			</Unauthenticated>
			<AuthLoading>
				<div className="flex h-full items-center justify-center">
					<Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
				</div>
			</AuthLoading>
		</>
	);
}

function ProfileSettings() {
	const navigate = useNavigate();
	const currentUser = useQuery(api.profiles.getCurrentProfile);
	const updateProfile = useMutation(api.profiles.updateProfile);
	const suggestedUsername = useQuery(
		api.profiles.generateSuggestedUsername,
		currentUser && "_isTemporary" in currentUser
			? { name: currentUser.name }
			: "skip",
	);

	const [name, setName] = useState("");
	const [username, setUsername] = useState("");
	const [debouncedUsername, setDebouncedUsername] = useState("");
	const [isSaving, setIsSaving] = useState(false);
	const [isNewUser, setIsNewUser] = useState(false);
	const [imageStorageId, setImageStorageId] = useState<
		Id<"_storage"> | undefined
	>(undefined);

	// Check if user is new (has temporary profile)
	useEffect(() => {
		if (currentUser && "_isTemporary" in currentUser) {
			setIsNewUser(true);
		} else {
			setIsNewUser(false);
		}
	}, [currentUser]);

	// Sync form with current user data
	useEffect(() => {
		if (currentUser) {
			setName(currentUser.name || "");
			// For new users, use suggested username; for existing users, use their username
			if ("_isTemporary" in currentUser) {
				// Will be set when suggestedUsername is available
				if (suggestedUsername) {
					setUsername(suggestedUsername);
					setDebouncedUsername(suggestedUsername);
				}
			} else {
				setUsername(currentUser.username || "");
				setDebouncedUsername(currentUser.username || "");
			}
			// Update imageStorageId from current user
			if (!("_isTemporary" in currentUser)) {
				setImageStorageId(
					(currentUser as { imageStorageId?: Id<"_storage"> })?.imageStorageId,
				);
			}
		}
	}, [currentUser, suggestedUsername]);

	// Debounce username for availability check
	useEffect(() => {
		if (!username || username === currentUser?.username) {
			setDebouncedUsername("");
			return;
		}

		const timer = setTimeout(() => {
			setDebouncedUsername(username);
		}, 500);

		return () => clearTimeout(timer);
	}, [username, currentUser?.username]);

	// Check username availability using query
	const usernameCheckResult = useQuery(
		api.profiles.checkUsernameAvailable,
		debouncedUsername && debouncedUsername !== currentUser?.username
			? { username: debouncedUsername }
			: "skip",
	);

	// Determine username availability status
	const usernameAvailable =
		!debouncedUsername || debouncedUsername === currentUser?.username
			? null
			: (usernameCheckResult?.available ?? null);
	const isCheckingUsername =
		debouncedUsername !== "" &&
		debouncedUsername !== currentUser?.username &&
		usernameCheckResult === undefined;

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!username.trim()) {
			toast.error("Username is required");
			return;
		}

		if (username !== currentUser?.username && usernameAvailable === false) {
			toast.error("Username is not available");
			return;
		}

		setIsSaving(true);
		try {
			await updateProfile({
				name: name.trim() || undefined,
				username: username.trim(),
			});

			if (isNewUser) {
				toast.success("Profile created successfully! Welcome!");
				navigate({ to: "/" });
			} else {
				toast.success("Profile updated successfully!");
			}
		} catch (error) {
			console.error("Failed to update profile:", error);
			if (error instanceof Error) {
				toast.error(error.message);
			} else {
				toast.error("Failed to update profile");
			}
		} finally {
			setIsSaving(false);
		}
	};

	const hasChanges =
		name !== (currentUser?.name || "") ||
		username !== (currentUser?.username || "");

	// Check if account is suspended
	const isSuspended = Boolean(
		currentUser &&
			!("_isTemporary" in currentUser) &&
			currentUser.suspendedAt !== undefined,
	);

	// Check if in dev mode (Vite provides import.meta.env.DEV)
	const isDevMode = Boolean(
		typeof import.meta !== "undefined" &&
			import.meta.env &&
			(import.meta.env as { DEV?: boolean }).DEV,
	);

	const handleLogout = () => {
		authClient.signOut({
			fetchOptions: {
				onSuccess: () => {
					navigate({
						to: "/",
					});
				},
				onError: (error) => {
					console.error("Logout error:", error);
					toast.error("Failed to sign out");
				},
			},
		});
	};

	return (
		<div className="min-h-screen bg-background">
			{/* Header */}
			<div className="border-b bg-card">
				<div className="mx-auto max-w-4xl px-6 py-4">
					<div className="flex items-center gap-4">
						{!isSuspended && (
							<Link to="/">
								<Button variant="ghost" size="icon">
									<ArrowLeft className="h-5 w-5" />
								</Button>
							</Link>
						)}
						<div>
							<h1 className="font-bold text-2xl">Profile Settings</h1>
							<p className="text-muted-foreground text-sm">
								Manage your profile information and preferences
							</p>
						</div>
					</div>
				</div>
			</div>

			{/* Content */}
			<div className="mx-auto max-w-4xl px-6 py-8">
				{/* Suspension Alert */}
				{isSuspended && (
					<Alert variant="destructive" className="mb-6">
						<AlertCircle className="h-4 w-4" />
						<AlertTitle>Account Suspended</AlertTitle>
						<AlertDescription>
							Your account has been suspended. You are not able to use this
							software.
						</AlertDescription>
						{isDevMode && (
							<div className="mt-4">
								<Button
									variant="outline"
									size="sm"
									onClick={handleLogout}
									className="border-destructive text-destructive hover:bg-destructive hover:text-destructive-foreground"
								>
									<LogOut className="mr-2 h-4 w-4" />
									Logout (Dev Mode)
								</Button>
							</div>
						)}
					</Alert>
				)}

				{isNewUser && !isSuspended && (
					<div className="mb-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
						<h3 className="mb-2 font-semibold text-blue-900">
							Complete Your Profile
						</h3>
						<p className="text-blue-800 text-sm">
							Please confirm your username to create your profile and start
							using the app.
						</p>
					</div>
				)}
				<form onSubmit={handleSubmit} className="space-y-8">
					{/* Profile Photo */}
					{!isSuspended && (
						<div className="space-y-2">
							<Label className="font-semibold text-base">Profile Photo</Label>
							<ProfilePhotoUpload
								currentStorageId={
									currentUser && "_isTemporary" in currentUser
										? undefined
										: imageStorageId
								}
								currentImageUrl={currentUser?.imageUrl ?? undefined}
								onUploadComplete={(storageId) => {
									// Update local state immediately for instant UI feedback
									setImageStorageId(storageId);
								}}
							/>
						</div>
					)}

					{/* Name */}
					<div className="space-y-2">
						<Label htmlFor="name">Display Name</Label>
						<Input
							id="name"
							type="text"
							value={name}
							onChange={(e) => setName(e.target.value)}
							placeholder="Your name"
							className="max-w-md"
							disabled={isSuspended ?? false}
						/>
						<p className="text-muted-foreground text-xs">
							This is the name that will be displayed to other users
						</p>
					</div>

					{/* Username */}
					<div className="space-y-2">
						<Label htmlFor="username">
							Username <span className="text-destructive">*</span>
						</Label>
						<div className="relative max-w-md">
							<Input
								id="username"
								type="text"
								value={username}
								onChange={(e) =>
									setUsername(
										e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
									)
								}
								placeholder="your-username"
								required
								className="pr-10"
								disabled={isSuspended ?? false}
							/>
							{isCheckingUsername && (
								<div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
									<Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
								</div>
							)}
							{!isCheckingUsername &&
								usernameAvailable !== null &&
								username !== currentUser?.username && (
									<div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
										{usernameAvailable ? (
											<Check className="h-4 w-4 text-green-600" />
										) : (
											<X className="h-4 w-4 text-red-600" />
										)}
									</div>
								)}
						</div>
						<p className="text-muted-foreground text-xs">
							Use this to invite others to channels. Only lowercase letters,
							numbers, and hyphens allowed.
						</p>
						{!isCheckingUsername &&
							usernameAvailable === false &&
							username !== currentUser?.username && (
								<p className="text-destructive text-xs">
									This username is already taken
								</p>
							)}
					</div>

					{/* Email */}
					<div className="space-y-2">
						<Label htmlFor="email">Email</Label>
						<Input
							id="email"
							type="email"
							value={currentUser?.email || ""}
							placeholder="your-email@example.com"
							className="max-w-md"
							disabled
							readOnly
						/>
						<p className="text-muted-foreground text-xs">
							Your email address cannot be changed
						</p>
					</div>

					{/* Save Button */}
					{!isSuspended && (
						<div className="flex gap-3">
							<Button
								type="submit"
								disabled={
									!username.trim() ||
									isSaving ||
									usernameAvailable === false ||
									(isNewUser && !suggestedUsername)
								}
							>
								{isSaving ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										{isNewUser ? "Creating Profile..." : "Saving..."}
									</>
								) : isNewUser ? (
									"Create Profile"
								) : (
									"Save Changes"
								)}
							</Button>
							{!isNewUser && (
								<Button
									type="button"
									variant="outline"
									onClick={() => {
										navigate({ to: "/" });
									}}
									disabled={isSaving}
								>
									Go to Chats
								</Button>
							)}
							{!isNewUser && hasChanges && (
								<Button
									type="button"
									variant="outline"
									onClick={() => {
										setName(currentUser?.name || "");
										setUsername(currentUser?.username || "");
									}}
									disabled={isSaving}
								>
									Cancel
								</Button>
							)}
						</div>
					)}
				</form>
			</div>
		</div>
	);
}
