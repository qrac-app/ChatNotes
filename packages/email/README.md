# @tanstack-convex-hackaton/email

Email functionality package for ChatNotes using Resend.

## Features

- ✅ Resend client instantiation
- ✅ Email sending with full options support
- ✅ Pre-built email templates
- ✅ TypeScript support
- ✅ Template rendering system

## Installation

```bash
# From the monorepo root
pnpm add @tanstack-convex-hackaton/email
```

### Environment Variables

!Important: You need to set the env variables on your convex project.

```bash
npx convex env add <API_KEY_NAME> <API_KEY_VALUE>
```


## Usage

### Basic Email Client

```typescript
import { createEmailClient } from '@tanstack-convex-hackaton/email'

const emailClient = createEmailClient(
  process.env.RESEND_API_KEY!,
  'ChatNotes <notify@resend.dev>'
)

// Send a simple email
const { data, error } = await emailClient.send({
  to: 'user@example.com',
  subject: 'Hello World',
  html: '<strong>It works!</strong>',
})

if (error) {
  console.error('Email error:', error)
} else {
  console.log('Email sent:', data)
}
```

### Using Email Templates

```typescript
import { createEmailClient, EmailTemplates } from '@tanstack-convex-hackaton/email'

const emailClient = createEmailClient(process.env.RESEND_API_KEY!)
const templates = new EmailTemplates()

// Send a welcome email
const welcomeEmail = templates.render('welcome', {
  userName: 'John Doe',
  condoName: 'Sunset Towers'
})

const { data, error } = await emailClient.send({
  to: 'john@example.com',
  ...welcomeEmail
})

// Send an invitation email
const invitationEmail = templates.render('invitation', {
  invitedBy: 'Jane Smith',
  condoName: 'Sunset Towers',
  invitationLink: 'https://app.micondominio.com/invite/abc123'
})

await emailClient.send({
  to: 'newuser@example.com',
  ...invitationEmail
})
```

### Available Templates

#### Welcome Email
- **Name**: `welcome`
- **Data**: `{ userName: string, condoName: string }`

#### Invitation Email
- **Name**: `invitation`
- **Data**: `{ invitedBy: string, condoName: string, invitationLink: string }`

#### Notification Email
- **Name**: `notification`
- **Data**: `{ title: string, message: string, condoName: string }`

### Custom Templates

```typescript
import { EmailTemplates } from '@tanstack-convex-hackaton/email'

const templates = new EmailTemplates()

// Register a custom template
templates.register({
  name: 'custom-notification',
  subject: 'Custom Notification',
  html: (data: { message: string }) => `
    <div>
      <h1>Custom Notification</h1>
      <p>${data.message}</p>
    </div>
  `,
  text: (data: { message: string }) => `Custom Notification\n\n${data.message}`
})

// Use the custom template
const email = templates.render('custom-notification', {
  message: 'This is a custom notification'
})
```

## API Reference

### `createEmailClient(apiKey: string, defaultFrom?: string)`

Creates an email client instance.

**Parameters:**
- `apiKey`: Resend API key
- `defaultFrom`: Default sender email (optional)

**Returns:** `EmailClient`

### `EmailClient`

```typescript
interface EmailClient {
  send: (options: EmailOptions) => Promise<{ data: any; error: any }>
  sendTemplate: (templateName: string, data: Record<string, any>, options: Partial<EmailOptions>) => Promise<{ data: any; error: any }>
  resend: Resend
}
```

### `EmailOptions`

```typescript
interface EmailOptions {
  to: string | string[]
  subject: string
  html?: string
  text?: string
  from?: string
  replyTo?: string
  cc?: string | string[]
  bcc?: string | string[]
  attachments?: Array<{
    filename: string
    content: Buffer | string
    contentType?: string
  }>
}
```

## Environment Variables

```env
RESEND_API_KEY=re_your_api_key_here
```

## Development

```bash
# Build the package
pnpm build

# Watch for changes
pnpm dev

# Type check
pnpm typecheck
``` 