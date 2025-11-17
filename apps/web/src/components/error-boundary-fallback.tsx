interface ErrorBoundaryFallbackProps {
	errorMessage: string;
	resetError: () => void;
}

export default function ErrorBoundaryFallback({
	errorMessage,
	resetError,
}: ErrorBoundaryFallbackProps) {
	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-6">
				<h2 className="mb-2 font-semibold text-red-900 text-xl">
					Application Error
				</h2>
				<p className="mb-4 text-red-700 text-sm">{errorMessage}</p>
				<button
					type="button"
					onClick={resetError}
					className="rounded bg-red-600 px-4 py-2 text-white"
				>
					Try Again
				</button>
			</div>
		</div>
	);
}
