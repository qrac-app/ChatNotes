import { api } from "@tanstack-convex-hackaton/backend/convex/_generated/api";
import type { Id } from "@tanstack-convex-hackaton/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Camera, Loader2, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "./ui/button";

interface ProfilePhotoUploadProps {
	currentStorageId?: Id<"_storage">;
	currentImageUrl?: string;
	onUploadComplete?: (storageId: Id<"_storage">) => void;
}

export function ProfilePhotoUpload({
	currentStorageId,
	currentImageUrl,
	onUploadComplete,
}: ProfilePhotoUploadProps) {
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	const [isUploading, setIsUploading] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);

	const generateUploadUrl = useMutation(api.profiles.generateUploadUrl);
	const updateProfileImage = useMutation(api.profiles.updateProfileImage);
	const currentImageStorageUrl = useQuery(
		api.profiles.getProfileImageUrl,
		currentStorageId ? { storageId: currentStorageId } : "skip",
	);

	const displayImageUrl =
		previewUrl || currentImageStorageUrl || currentImageUrl;

	const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;

		// Validate file type
		if (!file.type.startsWith("image/")) {
			toast.error("Please select an image file");
			return;
		}

		// Validate file size (max 5MB)
		if (file.size > 5 * 1024 * 1024) {
			toast.error("Image size must be less than 5MB");
			return;
		}

		setSelectedFile(file);

		// Create preview URL
		const reader = new FileReader();
		reader.onloadend = () => {
			setPreviewUrl(reader.result as string);
		};
		reader.readAsDataURL(file);
	};

	const handleUpload = async () => {
		if (!selectedFile) return;

		setIsUploading(true);
		try {
			// Step 1: Get a short-lived upload URL
			const postUrl = await generateUploadUrl();

			// Step 2: POST the file to the URL
			const result = await fetch(postUrl, {
				method: "POST",
				headers: { "Content-Type": selectedFile.type },
				body: selectedFile,
			});

			const { storageId } = await result.json();

			// Step 3: Save the storage ID to the database
			await updateProfileImage({ storageId });

			toast.success("Profile photo updated successfully!");
			setSelectedFile(null);
			setPreviewUrl(null);

			if (onUploadComplete) {
				onUploadComplete(storageId);
			}
		} catch (error) {
			console.error("Failed to upload photo:", error);
			toast.error("Failed to upload photo");
		} finally {
			setIsUploading(false);
		}
	};

	const handleCancel = () => {
		setSelectedFile(null);
		setPreviewUrl(null);
		if (fileInputRef.current) {
			fileInputRef.current.value = "";
		}
	};

	const handleRemoveClick = () => {
		if (fileInputRef.current) {
			fileInputRef.current.click();
		}
	};

	return (
		<div className="space-y-4">
			<div className="flex items-center gap-6">
				{/* Photo Preview */}
				<div className="relative">
					<div className="h-32 w-32 overflow-hidden rounded-full border-4 border-border bg-muted">
						{displayImageUrl ? (
							<img
								src={displayImageUrl}
								alt="Profile"
								className="h-full w-full object-cover"
							/>
						) : (
							<div className="flex h-full w-full items-center justify-center text-muted-foreground">
								<Camera className="h-12 w-12" />
							</div>
						)}
					</div>

					{/* Upload button overlay */}
					{!selectedFile && (
						<button
							type="button"
							onClick={handleRemoveClick}
							className="absolute inset-0 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity hover:opacity-100"
						>
							<Upload className="h-8 w-8 text-white" />
						</button>
					)}
				</div>

				{/* Upload Controls */}
				<div className="flex-1 space-y-2">
					<input
						ref={fileInputRef}
						type="file"
						accept="image/*"
						onChange={handleFileSelect}
						className="hidden"
					/>

					{selectedFile ? (
						<div className="space-y-2">
							<p className="text-muted-foreground text-sm">
								{selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
							</p>
							<div className="flex gap-2">
								<Button onClick={handleUpload} disabled={isUploading} size="sm">
									{isUploading ? (
										<>
											<Loader2 className="mr-2 h-4 w-4 animate-spin" />
											Uploading...
										</>
									) : (
										<>
											<Upload className="mr-2 h-4 w-4" />
											Upload Photo
										</>
									)}
								</Button>
								<Button
									onClick={handleCancel}
									disabled={isUploading}
									variant="outline"
									size="sm"
								>
									<X className="mr-2 h-4 w-4" />
									Cancel
								</Button>
							</div>
						</div>
					) : (
						<div className="space-y-2">
							<Button
								onClick={handleRemoveClick}
								variant="outline"
								size="sm"
								type="button"
							>
								<Upload className="mr-2 h-4 w-4" />
								Choose Photo
							</Button>
							<p className="text-muted-foreground text-xs">
								PNG, JPG or GIF (max 5MB)
							</p>
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
