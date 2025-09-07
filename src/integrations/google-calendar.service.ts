import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { google, calendar_v3 } from 'googleapis';
import { Task } from '../tasks/entities/task.entity';
import { User } from '../users/entities/user.entity';
import { GoogleToken } from './entities/google-token.entity';

@Injectable()
export class GoogleCalendarService {
  private calendar: calendar_v3.Calendar;

  constructor(
    private configService: ConfigService,
    @InjectRepository(GoogleToken)
    private googleTokenRepository: Repository<GoogleToken>,
  ) {}

  private createOAuth2Client(): any {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    const clientSecret = this.configService.get<string>('GOOGLE_CLIENT_SECRET');
    const redirectUri = this.configService.get<string>('GOOGLE_REDIRECT_URI');

    if (!clientId || !clientSecret || !redirectUri) {
      throw new Error('Google OAuth2 credentials not configured. Please check GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI environment variables.');
    }

    return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  }

  async createTaskEvent(task: Task, user: User, assignee?: User): Promise<string> {
    try {
      const auth = await this.getAuthenticatedClient(user.id);
      const calendar = google.calendar({ version: 'v3', auth });

      const assignmentDate = new Date();
      const taskDueDate = task.dueDate ? new Date(task.dueDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      
      if (task.workingDays && task.workingDays.length > 0 && task.startTime && task.endTime) {
        return await this.createScheduledTaskEvents(task, calendar, assignmentDate, taskDueDate, assignee);
      } else {
        return await this.createSingleTaskEvent(task, calendar, assignmentDate, taskDueDate, assignee);
      }
    } catch (error) {
      console.error('Error creating calendar event:', error);
      throw new Error('Failed to create calendar event');
    }
  }

  private async createScheduledTaskEvents(
    task: Task, 
    calendar: any, 
    assignmentDate: Date, 
    taskDueDate: Date, 
    assignee?: User
  ): Promise<string> {
    const dayMap: { [key: string]: number } = {
      'sunday': 0, 'monday': 1, 'tuesday': 2, 'wednesday': 3, 
      'thursday': 4, 'friday': 5, 'saturday': 6
    };

    const workingDayNumbers = task.workingDays.map(day => dayMap[day.toLowerCase()]);
    const events: string[] = [];
    
    let currentDate = new Date(assignmentDate);
    
    while (currentDate <= taskDueDate) {
      const dayOfWeek = currentDate.getDay();
      
      if (workingDayNumbers.includes(dayOfWeek)) {
        const [startHour, startMin] = task.startTime.split(':').map(Number);
        const [endHour, endMin] = task.endTime.split(':').map(Number);
        
        const eventStart = new Date(currentDate);
        eventStart.setHours(startHour, startMin, 0, 0);
        
        const eventEnd = new Date(currentDate);
        eventEnd.setHours(endHour, endMin, 0, 0);
        
        if (currentDate.toDateString() === taskDueDate.toDateString() && eventStart > taskDueDate) {
          break;
        }
        
        if (currentDate.toDateString() === taskDueDate.toDateString() && eventEnd > taskDueDate) {
          eventEnd.setTime(taskDueDate.getTime());
        }

        const event: calendar_v3.Schema$Event = {
          summary: `📋 Task: ${task.title}`,
          description: `${task.description || 'No description provided'}\n\n` +
                      `📅 Assigned: ${assignmentDate.toLocaleDateString()} at ${assignmentDate.toLocaleTimeString()}\n` +
                      `⏰ Due Date: ${taskDueDate.toLocaleDateString()} at ${taskDueDate.toLocaleTimeString()}\n` +
                      `👤 Assigned by: ${task.user?.name || 'Admin'}\n` +
                      `🏷️ Status: ${task.status}\n` +
                      `📊 Priority: ${task.priority || 'Medium'}\n` +
                      `⏱️ Working Hours: ${task.startTime} - ${task.endTime}\n` +
                      `📆 Working Days: ${task.workingDays.join(', ')}\n\n` +
                      `💡 This is a scheduled work session for your task.`,
          start: {
            dateTime: eventStart.toISOString(),
            timeZone: 'UTC',
          },
          end: {
            dateTime: eventEnd.toISOString(),
            timeZone: 'UTC',
          },
          attendees: assignee ? [{ email: assignee.email }] : [],
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'popup', minutes: 15 },
            ],
          },
          colorId: '9',
          transparency: 'opaque',
        };

        const response = await calendar.events.insert({
          calendarId: 'primary',
          requestBody: event,
        });

        if (response.data.id) {
          events.push(response.data.id);
        }
      }
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
    
    return events[0] || '';
  }

  private async createSingleTaskEvent(
    task: Task, 
    calendar: any, 
    assignmentDate: Date, 
    taskDueDate: Date, 
    assignee?: User
  ): Promise<string> {
    const event: calendar_v3.Schema$Event = {
      summary: `📋 Task: ${task.title}`,
      description: `${task.description || 'No description provided'}\n\n` +
                  `📅 Assigned: ${assignmentDate.toLocaleDateString()} at ${assignmentDate.toLocaleTimeString()}\n` +
                  `⏰ Due Date: ${taskDueDate.toLocaleDateString()} at ${taskDueDate.toLocaleTimeString()}\n` +
                  `👤 Assigned by: ${task.user?.name || 'Admin'}\n` +
                  `🏷️ Status: ${task.status}\n` +
                  `📊 Priority: ${task.priority || 'Medium'}\n\n` +
                  `💡 This event shows your complete timeline to finish the task.`,
      start: {
        dateTime: assignmentDate.toISOString(),
        timeZone: 'UTC',
      },
      end: {
        dateTime: taskDueDate.toISOString(),
        timeZone: 'UTC',
      },
      attendees: assignee ? [{ email: assignee.email }] : [],
      reminders: {
        useDefault: false,
        overrides: [
          { method: 'email', minutes: 24 * 60 },
          { method: 'popup', minutes: 60 },
        ],
      },
      colorId: '9',
      transparency: 'transparent',
    };

    const response = await calendar.events.insert({
      calendarId: 'primary',
      requestBody: event,
    });

    return response.data.id || '';
  }

  async updateTaskEvent(eventId: string, task: Task, user: User, assignee?: User): Promise<void> {
    try {
      const auth = await this.getAuthenticatedClient(user.id);
      const calendar = google.calendar({ version: 'v3', auth });

      const existingEvent = await calendar.events.get({
        calendarId: 'primary',
        eventId: eventId,
      });

      const originalStartTime = existingEvent.data.start?.dateTime || new Date().toISOString();
      const taskDueDate = task.dueDate ? new Date(task.dueDate) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

      const event: calendar_v3.Schema$Event = {
        summary: `📋 Task: ${task.title}`,
        description: `${task.description || 'No description provided'}\n\n` +
                    `📅 Originally Assigned: ${new Date(originalStartTime).toLocaleDateString()} at ${new Date(originalStartTime).toLocaleTimeString()}\n` +
                    `⏰ Due Date: ${taskDueDate.toLocaleDateString()} at ${taskDueDate.toLocaleTimeString()}\n` +
                    `👤 Assigned by: ${task.user?.name || 'Admin'}\n` +
                    `🏷️ Status: ${task.status}\n` +
                    `📊 Priority: ${task.priority || 'Medium'}\n\n` +
                    `💡 This event shows your complete timeline to finish the task.`,
        start: {
          dateTime: originalStartTime,
          timeZone: 'UTC',
        },
        end: {
          dateTime: taskDueDate.toISOString(),
          timeZone: 'UTC',
        },
        attendees: assignee ? [{ email: assignee.email }] : [],
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 },
            { method: 'popup', minutes: 60 },
          ],
        },
        colorId: '9',
        transparency: 'transparent',
      };

      await calendar.events.update({
        calendarId: 'primary',
        eventId: eventId,
        requestBody: event,
      });
    } catch (error) {
      console.error('Error updating calendar event:', error);
      throw new Error('Failed to update calendar event');
    }
  }

  async deleteTaskEvent(eventId: string, user: User): Promise<void> {
    try {
      const auth = await this.getAuthenticatedClient(user.id);
      const calendar = google.calendar({ version: 'v3', auth });

      await calendar.events.delete({
        calendarId: 'primary',
        eventId: eventId,
      });
    } catch (error) {
      console.error('Error deleting calendar event:', error);
      throw new Error('Failed to delete calendar event');
    }
  }

  async getTaskEvents(user: User, startDate?: Date, endDate?: Date): Promise<calendar_v3.Schema$Event[]> {
    try {
      const auth = await this.getAuthenticatedClient(user.id);
      const calendar = google.calendar({ version: 'v3', auth });

      const response = await calendar.events.list({
        calendarId: 'primary',
        timeMin: startDate?.toISOString() || new Date().toISOString(),
        timeMax: endDate?.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
        q: 'Task:',
      });

      return response.data.items || [];
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      throw new Error('Failed to fetch calendar events');
    }
  }

  async createRecurringTaskEvent(
    task: Task,
    user: User, 
    assignee?: User, 
    recurrence?: string[]
  ): Promise<string> {
    try {
      const auth = await this.getAuthenticatedClient(user.id);
      const calendar = google.calendar({ version: 'v3', auth });

      const event: calendar_v3.Schema$Event = {
        summary: `Recurring Task: ${task.title}`,
        description: task.description || '',
        start: {
          dateTime: task.dueDate 
            ? new Date(task.dueDate).toISOString() 
            : new Date().toISOString(),
          timeZone: 'UTC',
        },
        end: {
          dateTime: task.dueDate 
            ? new Date(new Date(task.dueDate).getTime() + 60 * 60 * 1000).toISOString()
            : new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          timeZone: 'UTC',
        },
        recurrence: recurrence || ['RRULE:FREQ=WEEKLY'],
        attendees: assignee ? [{ email: assignee.email }] : [],
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'email', minutes: 24 * 60 },
            { method: 'popup', minutes: 60 },
          ],
        },
      };

      const response = await calendar.events.insert({
        calendarId: 'primary',
        requestBody: event,
      });

      return response.data.id || '';
    } catch (error) {
      console.error('Error creating recurring calendar event:', error);
      throw new Error('Failed to create recurring calendar event');
    }
  }

  async getAuthUrl(): Promise<string> {
    const auth = this.createOAuth2Client();

    const url = auth.generateAuthUrl({
      access_type: 'offline',
      scope: ['https://www.googleapis.com/auth/calendar'],
      prompt: 'consent',
    });

    return url;
  }

  async storeAuthCode(authCode: string): Promise<string> {
    try {
      const tempToken = this.googleTokenRepository.create({
        authCode,
        isAuthorized: false,
      });

      const savedToken = await this.googleTokenRepository.save(tempToken);
      return savedToken.id;
    } catch (error) {
      console.error('Error storing auth code:', error);
      throw new Error('Failed to store authorization code');
    }
  }

  async completeAuthWithCode(tokenId: string, userId: string): Promise<void> {
    try {
      const tempToken = await this.googleTokenRepository.findOne({
        where: { id: tokenId, isAuthorized: false }
      });

      if (!tempToken || !tempToken.authCode) {
        throw new Error('Invalid or expired authorization session');
      }

      const auth = this.createOAuth2Client();
      const { tokens } = await auth.getToken(tempToken.authCode);

      tempToken.accessToken = tokens.access_token;
      tempToken.refreshToken = tokens.refresh_token;
      tempToken.expiryDate = tokens.expiry_date || null;
      tempToken.userId = userId;
      tempToken.isAuthorized = true;
      tempToken.authCode = undefined;

      await this.googleTokenRepository.save(tempToken);
    } catch (error) {
      console.error('Error completing authorization:', error);
      throw new Error('Failed to complete authorization');
    }
  }

  async saveGoogleTokens(userId: string, tokens: any): Promise<void> {
    try {
      let googleToken = await this.googleTokenRepository.findOne({
        where: { userId }
      });

      if (googleToken) {
        googleToken.accessToken = tokens.access_token;
        googleToken.refreshToken = tokens.refresh_token || googleToken.refreshToken;
        googleToken.expiryDate = tokens.expiry_date || null;
      } else {
        googleToken = this.googleTokenRepository.create({
          userId,
          accessToken: tokens.access_token,
          refreshToken: tokens.refresh_token,
          expiryDate: tokens.expiry_date || null,
          isAuthorized: true,
        });
      }

      await this.googleTokenRepository.save(googleToken);
    } catch (error) {
      console.error('Error saving Google tokens:', error);
      throw new Error('Failed to save Google tokens');
    }
  }

  private async getAuthenticatedClient(userId: string): Promise<any> {
    try {
      const googleToken = await this.googleTokenRepository.findOne({
        where: { userId, isAuthorized: true }
      });

      if (!googleToken || !googleToken.accessToken) {
        throw new Error('User not authenticated with Google Calendar');
      }

      const auth = this.createOAuth2Client();
      
      auth.setCredentials({
        access_token: googleToken.accessToken,
        refresh_token: googleToken.refreshToken,
        expiry_date: googleToken.expiryDate,
      });

      auth.on('tokens', async (tokens) => {
        if (tokens.refresh_token) {
          await this.saveGoogleTokens(userId, tokens);
        }
      });

      return auth;
    } catch (error) {
      console.error('Error getting authenticated client:', error);
      throw new Error('Failed to authenticate with Google Calendar');
    }
  }

  async disconnectGoogleCalendar(userId: string): Promise<void> {
    try {
      await this.googleTokenRepository.delete({ userId });
    } catch (error) {
      console.error('Error disconnecting Google Calendar:', error);
      throw new Error('Failed to disconnect Google Calendar');
    }
  }

  async isUserConnected(userId: string): Promise<boolean> {
    try {
      const googleToken = await this.googleTokenRepository.findOne({
        where: { userId, isAuthorized: true }
      });
      return !!googleToken?.accessToken;
    } catch (error) {
      console.error('Error checking user connection:', error);
      return false;
    }
  }
}
