import { Html } from "@react-email/components";

export interface VerifyEmailTemplateProps {
	url: string;
}

export function VerifyEmailTemplate({ url }: VerifyEmailTemplateProps) {
	return (
		<Html
			style={{
				fontFamily: "Arial, sans-serif",
				maxWidth: "600px",
				margin: "0 auto",
			}}
		>
			<h1 style={{ color: "#2563eb" }}>Verify Your Email</h1>
			<p>Hello,</p>
			<p>
				Thank you for signing up! Please verify your email address to complete
				your registration.
			</p>
			<div style={{ textAlign: "center", margin: "30px 0" }}>
				<a
					href={url}
					style={{
						display: "inline-block",
						padding: "12px 24px",
						backgroundColor: "#2563eb",
						color: "#ffffff",
						textDecoration: "none",
						borderRadius: "6px",
						fontWeight: "bold",
					}}
				>
					Verify Email Address
				</a>
			</div>
			<p style={{ color: "#666", fontSize: "14px" }}>
				If the button doesn't work, you can copy and paste this link into your
				browser:
			</p>
			<p style={{ color: "#2563eb", fontSize: "14px", wordBreak: "break-all" }}>
				{url}
			</p>
			<p>
				Best regards,
				<br />
				The ChatNote Team
			</p>
		</Html>
	);
}
