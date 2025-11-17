export interface NotificationTemplateProps {
	title: string;
	message: string;
	condoName: string;
}

export function NotificationTemplate({
	title,
	message,
	condoName,
}: NotificationTemplateProps) {
	return (
		<div
			style={{
				fontFamily: "Arial, sans-serif",
				maxWidth: "600px",
				margin: "0 auto",
			}}
		>
			<h1 style={{ color: "#2563eb" }}>{title}</h1>
			<p>Hello,</p>
			<p>{message}</p>
			<p>This notification is from {condoName}.</p>
			<p>
				Best regards,
				<br />
				The MiCondominioWeb Team
			</p>
		</div>
	);
}
