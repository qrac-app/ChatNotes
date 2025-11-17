interface DefaultErrorUIProps {
	errorMessage: string;
}

export default function DefaultErrorUI({ errorMessage }: DefaultErrorUIProps) {
	return (
		<div className="flex min-h-screen items-center justify-center p-4">
			<div className="max-w-md rounded-lg border border-red-200 bg-red-50 p-6 text-center">
				<h2 className="mb-2 font-semibold text-red-900 text-xl">
					Something went wrong
				</h2>
				<p className="mb-4 text-red-700 text-sm">{errorMessage}</p>
				<button
					type="button"
					onClick={() => window.location.reload()}
					className="rounded bg-red-600 px-4 py-2 text-white hover:bg-red-700"
				>
					Reload Page
				</button>
			</div>
		</div>
	);
}
