import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get('SMTP_HOST'),
      port: this.configService.get('SMTP_PORT'),
      secure: this.configService.get('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get('SMTP_USER'),
        pass: this.configService.get('SMTP_PASS'),
      },
    });
  }

  async sendTaskAssignedEmail(userEmail: string, userName: string, taskTitle: string) {
    const mailOptions = {
      from: this.configService.get('SMTP_FROM'),
      to: userEmail,
      subject: 'New Task Assigned',
      html: `
        <h2>New Task Assigned</h2>
        <p>Hello ${userName},</p>
        <p>You have been assigned a new task: <strong>${taskTitle}</strong></p>
        <p>Please log in to your dashboard to view the task details.</p>
        <p>Best regards,<br>Task Management Team</p>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('Task assignment email sent successfully');
    } catch (error) {
      console.error('Error sending task assignment email:', error);
    }
  }

  async sendTaskSubmittedEmail(adminEmail: string, userName: string, taskTitle: string) {
    const mailOptions = {
      from: this.configService.get('SMTP_FROM'),
      to: adminEmail,
      subject: 'Task Submitted for Review',
      html: `
        <h2>Task Submitted</h2>
        <p>Hello Admin,</p>
        <p><strong>${userName}</strong> has submitted the task: <strong>${taskTitle}</strong></p>
        <p>Please log in to review the completed task.</p>
        <p>Best regards,<br>Task Management System</p>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log('Task submission email sent successfully');
    } catch (error) {
      console.error('Error sending task submission email:', error);
    }
  }
}
