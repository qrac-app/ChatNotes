import { pretty, render } from "@react-email/render";
import type { JSX } from "react";
import { type CreateEmailResponse, Resend } from "resend";
import { EmailTemplateMap } from "../templates";
import type { EmailTemplate, TemplateDataMap } from "../templates/types";

export class EmailClient {
	private resend: Resend;
	private defaultFrom: string;

	constructor(apiKey: string, defaultFrom?: string) {
		this.resend = new Resend(apiKey);
		this.defaultFrom = defaultFrom || "MiCondominioWeb <notify@resend.dev>";
	}

	public async sendHtml(
		toList: string[],
		subject: string,
		html: string,
	): Promise<CreateEmailResponse> {
		const response = await this.resend.emails.send({
			from: this.defaultFrom,
			to: toList,
			subject: subject,
			html,
		});
		return response;
	}

	private async sendTemplate(
		toList: string[],
		subject: string,
		template: JSX.Element,
	): Promise<CreateEmailResponse> {
		const html = await pretty(await render(template));
		const response = await this.resend.emails.send({
			from: this.defaultFrom,
			to: toList,
			subject: subject,
			// react: template,
			html,
		});

		return response;
	}

	public async sendEmail<T extends EmailTemplate>(
		templateName: T,
		toList: string[],
		subject: string,
		templateData: TemplateDataMap[T],
	): Promise<CreateEmailResponse> {
		const templateComponent = EmailTemplateMap[templateName];

		if (!templateComponent) {
			throw new Error(`Template '${templateName}' not found`);
		}

		const template = templateComponent(templateData);
		return await this.sendTemplate(toList, subject, template);
	}

	// public getTemplateJSX<T extends EmailTemplate>(templateName: T, templateData: TemplateDataMap[T]): JSX.Element {
	//   const templateComponent = EmailTemplateMap[templateName];
	//   if (!templateComponent) {
	//     throw new Error(`Template '${templateName}' not found`);
	//   }
	//   return templateComponent(templateData);
	// }
}
