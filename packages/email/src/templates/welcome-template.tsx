export interface WelcomeTemplateProps {
	userName: string;
	condoName: string;
}

export function WelcomeTemplate({ userName, condoName }: WelcomeTemplateProps) {
	return (
		<div
			style={{
				fontFamily: "Arial, sans-serif",
				maxWidth: "600px",
				margin: "0 auto",
			}}
		>
			<h1 style={{ color: "#2563eb" }}>Welcome to ChatNote!</h1>
			<p>Hello {userName},</p>
			<p>
				Welcome to {condoName}! We're excited to have you as part of our
				community.
			</p>
			<p>
				You can now access all the features of our condominium management
				platform.
			</p>
			<p>
				Best regards,
				<br />
				The ChatNote Team
			</p>
		</div>
	);
}
