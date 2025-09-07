import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@notionhq/client';
import { Task, TaskStatus } from '../tasks/entities/task.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class NotionService {
  private notion: Client;
  private databaseId: string;

  constructor(private configService: ConfigService) {
    const notionToken = this.configService.get<string>('NOTION_TOKEN');
    if (!notionToken) {
      console.warn('NOTION_TOKEN not configured');
    }
    
    this.notion = new Client({
      auth: notionToken,
    });
    this.databaseId = this.configService.get<string>('NOTION_DATABASE_ID') || '';
  }

  async createTaskInNotion(task: Task, assignee?: User): Promise<string> {
    try {
      const properties: any = {
        Title: {
          title: [
            {
              text: {
                content: task.title,
              },
            },
          ],
        },
        Description: {
          rich_text: [
            {
              text: {
                content: task.description || '',
              },
            },
          ],
        },
        Status: {
          select: {
            name: this.mapTaskStatusToNotion(task.status),
          },
        },
        Priority: {
          select: {
            name: task.priority,
          },
        },
        'Task ID': {
          rich_text: [
            {
              text: {
                content: task.id,
              },
            },
          ],
        },
      };

      if (task.dueDate) {
        properties['Due Date'] = {
          date: {
            start: task.dueDate.toISOString().split('T')[0],
          },
        };
      }

      if (assignee) {
        properties.Assignee = {
          rich_text: [
            {
              text: {
                content: assignee.name,
              },
            },
          ],
        };
      }

      if (task.tags && task.tags.length > 0) {
        properties.Tags = {
          multi_select: task.tags.map((tag) => ({ name: tag })),
        };
      }

      const response = await this.notion.pages.create({
        parent: {
          database_id: this.databaseId,
        },
        properties,
      });

      return response.id;
    } catch (error) {
      console.error('Error creating task in Notion:', error);
      throw new Error('Failed to create task in Notion');
    }
  }

  async updateTaskInNotion(notionPageId: string, task: Task, assignee?: User): Promise<void> {
    try {
      const properties: any = {
        Title: {
          title: [
            {
              text: {
                content: task.title,
              },
            },
          ],
        },
        Description: {
          rich_text: [
            {
              text: {
                content: task.description || '',
              },
            },
          ],
        },
        Status: {
          select: {
            name: this.mapTaskStatusToNotion(task.status),
          },
        },
        Priority: {
          select: {
            name: task.priority,
          },
        },
      };

      if (task.dueDate) {
        properties['Due Date'] = {
          date: {
            start: task.dueDate.toISOString().split('T')[0],
          },
        };
      }

      if (assignee) {
        properties.Assignee = {
          rich_text: [
            {
              text: {
                content: assignee.name,
              },
            },
          ],
        };
      }

      if (task.tags && task.tags.length > 0) {
        properties.Tags = {
          multi_select: task.tags.map((tag) => ({ name: tag })),
        };
      }

      await this.notion.pages.update({
        page_id: notionPageId,
        properties,
      });
    } catch (error) {
      console.error('Error updating task in Notion:', error);
      throw new Error('Failed to update task in Notion');
    }
  }

  async deleteTaskFromNotion(notionPageId: string): Promise<void> {
    try {
      await this.notion.pages.update({
        page_id: notionPageId,
        archived: true,
      });
    } catch (error) {
      console.error('Error deleting task from Notion:', error);
      throw new Error('Failed to delete task from Notion');
    }
  }

  async syncTaskFromNotion(notionPageId: string): Promise<any> {
    try {
      const response = await this.notion.pages.retrieve({
        page_id: notionPageId,
      });
      return response;
    } catch (error) {
      console.error('Error syncing task from Notion:', error);
      throw new Error('Failed to sync task from Notion');
    }
  }

  async createDatabase(): Promise<string> {
    try {
      const response = await this.notion.databases.create({
        parent: {
          type: 'page_id',
          page_id: this.configService.get<string>('NOTION_PAGE_ID') || '',
        },
        title: [
          {
            type: 'text',
            text: {
              content: 'Taskboard Tasks',
            },
          },
        ],
        properties: {
          Title: {
            title: {},
          },
          Description: {
            rich_text: {},
          },
          Status: {
            select: {
              options: [
                { name: 'To Do', color: 'gray' },
                { name: 'In Progress', color: 'blue' },
                { name: 'Done', color: 'green' },
              ],
            },
          },
          Priority: {
            select: {
              options: [
                { name: 'LOW', color: 'gray' },
                { name: 'MEDIUM', color: 'yellow' },
                { name: 'HIGH', color: 'red' },
              ],
            },
          },
          'Due Date': {
            date: {},
          },
          Assignee: {
            rich_text: {},
          },
          Tags: {
            multi_select: {
              options: [],
            },
          },
          'Task ID': {
            rich_text: {},
          },
        },
      });

      return response.id;
    } catch (error) {
      console.error('Error creating Notion database:', error);
      throw new Error('Failed to create Notion database');
    }
  }

  private mapTaskStatusToNotion(status: TaskStatus): string {
    switch (status) {
      case TaskStatus.PENDING:
        return 'To Do';
      case TaskStatus.IN_PROGRESS:
        return 'In Progress';
      case TaskStatus.COMPLETED:
      case TaskStatus.DONE:
        return 'Done';
      default:
        return 'To Do';
    }
  }
}
