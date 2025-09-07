import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task, TaskStatus } from './entities/task.entity';
import { User } from '../users/entities/user.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationsGateway } from '../notifications/notifications.gateway';
import { EmailService } from '../notifications/email.service';
import { NotificationType } from '../notifications/entities/notification.entity';
import { GoogleCalendarService } from '../integrations/google-calendar.service';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  constructor(
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
    @InjectRepository(User)
    private usersRepository: Repository<User>,
    private notificationsService: NotificationsService,
    private notificationsGateway: NotificationsGateway,
    private emailService: EmailService,
    private googleCalendarService: GoogleCalendarService,
  ) {}

  async create(createTaskDto: CreateTaskDto, user: User): Promise<Task> {
    const task = this.tasksRepository.create({
      ...createTaskDto,
      user: user,
      userId: user.id,
    });

    const savedTask = await this.tasksRepository.save(task);

    const notification = await this.notificationsService.create({
      type: NotificationType.TASK_CREATED,
      message: `Task "${savedTask.title}" has been created`,
      userId: user.id,
    });

    await this.notificationsGateway.sendNotificationToUser(user.id, notification);
    await this.notificationsGateway.sendUnreadCountUpdate(user.id);

    return savedTask;
  }

  async findAll(user: User, page: number = 1, limit: number = 10): Promise<any> {
    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoin('task.user', 'user')
      .leftJoin('task.assignee', 'assignee')
      .select([
        'task.id',
        'task.title',
        'task.description',
        'task.priority',
        'task.status',
        'task.dueDate',
        'task.tags',
        'task.workingDays',
        'task.startTime',
        'task.endTime',
        'task.userId',
        'task.assigneeId',
        'task.createdAt',
        'task.updatedAt'
      ])
      .addSelect([
        'user.id',
        'user.name',
        'user.email'
      ])
      .addSelect([
        'assignee.id',
        'assignee.name',
        'assignee.email'
      ])
      .orderBy('task.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [tasks, total] = await queryBuilder.getManyAndCount();

    return {
      tasks,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async findUserTasks(user: User, page: number = 1, limit: number = 10) {
    const queryBuilder = this.tasksRepository
      .createQueryBuilder('task')
      .leftJoin('task.user', 'user')
      .leftJoin('task.assignee', 'assignee')
      .where('task.assigneeId = :userId OR task.userId = :userId', { userId: user.id })
      .select([
        'task.id',
        'task.title',
        'task.description',
        'task.priority',
        'task.status',
        'task.dueDate',
        'task.tags',
        'task.workingDays',
        'task.startTime',
        'task.endTime',
        'task.userId',
        'task.assigneeId',
        'task.createdAt',
        'task.updatedAt'
      ])
      .addSelect([
        'user.id',
        'user.name',
        'user.email'
      ])
      .addSelect([
        'assignee.id',
        'assignee.name',
        'assignee.email'
      ])
      .orderBy('task.createdAt', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [tasks, total] = await queryBuilder.getManyAndCount();

    return {
      tasks,
      total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
    };
  }

  async findOne(id: string, user: User): Promise<Task> {
    const task = await this.tasksRepository
      .createQueryBuilder('task')
      .leftJoin('task.user', 'user')
      .leftJoin('task.assignee', 'assignee')
      .where('task.id = :id', { id })
      .select([
        'task.id',
        'task.title',
        'task.description',
        'task.priority',
        'task.status',
        'task.dueDate',
        'task.tags',
        'task.workingDays',
        'task.startTime',
        'task.endTime',
        'task.userId',
        'task.assigneeId',
        'task.createdAt',
        'task.updatedAt'
      ])
      .addSelect([
        'user.id',
        'user.name',
        'user.email'
      ])
      .addSelect([
        'assignee.id',
        'assignee.name',
        'assignee.email'
      ])
      .getOne();

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    return task;
  }

  async update(id: string, updateTaskDto: UpdateTaskDto, user: User): Promise<Task> {
    const task = await this.findOne(id, user);

    Object.assign(task, updateTaskDto);
    const updatedTask = await this.tasksRepository.save(task);

    if (updateTaskDto.status === TaskStatus.COMPLETED) {
      const notification = await this.notificationsService.create({
        type: NotificationType.TASK_COMPLETED,
        message: `Task "${task.title}" has been marked as completed`,
        userId: task.userId,
      });

      await this.notificationsGateway.sendNotificationToUser(task.userId, notification);
      await this.notificationsGateway.sendUnreadCountUpdate(task.userId);

      if (task.assigneeId && task.assigneeId !== task.userId) {
        const assigneeNotification = await this.notificationsService.create({
          type: NotificationType.TASK_COMPLETED,
          message: `Task "${task.title}" that was assigned to you has been marked as completed`,
          userId: task.assigneeId,
        });

        await this.notificationsGateway.sendNotificationToUser(task.assigneeId, assigneeNotification);
        await this.notificationsGateway.sendUnreadCountUpdate(task.assigneeId);
      }
    }

    return updatedTask;
  }

  async remove(id: string, user: User): Promise<void> {
    const task = await this.findOne(id, user);
    await this.tasksRepository.remove(task);
  }

  async submitTask(id: string, user: User): Promise<Task> {
    const task = await this.findOne(id, user);

    if (task.status === TaskStatus.COMPLETED) {
      throw new BadRequestException('Task is already completed');
    }

    task.status = TaskStatus.COMPLETED;
    const updatedTask = await this.tasksRepository.save(task);

    const notification = await this.notificationsService.create({
      message: `${user.name} has submitted the task: ${task.title}`,
      type: NotificationType.TASK_SUBMITTED,
      userId: task.userId,
    });

    await this.notificationsGateway.sendNotificationToUser(task.userId, notification);
    await this.notificationsGateway.sendUnreadCountUpdate(task.userId);

    const taskCreator = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.id = :id', { id: task.userId })
      .select([
        'user.id',
        'user.name',
        'user.email'
      ])
      .getOne();
      
    if (taskCreator) {
      await this.emailService.sendTaskSubmittedEmail(taskCreator.email, user.name, task.title);
    }

    return updatedTask;
  }

  async assignTask(taskId: string, assigneeId: string, user: User): Promise<Task> {
    const task = await this.findOne(taskId, user);
    
    const assignee = await this.usersRepository
      .createQueryBuilder('user')
      .where('user.id = :id', { id: assigneeId })
      .select([
        'user.id',
        'user.name',
        'user.email'
      ])
      .getOne();
    
    if (!assignee) {
      throw new BadRequestException('Assignee not found');
    }

    const isReassignment = task.assigneeId && task.assigneeId !== assigneeId;
    const previousAssigneeId = task.assigneeId;

    task.assigneeId = assigneeId;
    const updatedTask = await this.tasksRepository.save(task);

    const assigneeNotification = await this.notificationsService.create({
      message: `You have been assigned ${isReassignment ? 'a reassigned' : 'a new'} task: ${task.title}`,
      type: NotificationType.TASK_ASSIGNED,
      userId: assigneeId,
    });

    await this.notificationsGateway.sendNotificationToUser(assigneeId, assigneeNotification);
    await this.notificationsGateway.sendUnreadCountUpdate(assigneeId);

    const adminMessage = isReassignment 
      ? `Task "${task.title}" has been reassigned to ${assignee.name}`
      : `Task "${task.title}" has been assigned to ${assignee.name}`;
    
    const adminNotification = await this.notificationsService.create({
      message: adminMessage,
      type: NotificationType.TASK_ASSIGNED,
      userId: user.id,
    });

    await this.notificationsGateway.sendNotificationToUser(user.id, adminNotification);
    await this.notificationsGateway.sendUnreadCountUpdate(user.id);

    if (isReassignment && previousAssigneeId) {
      const previousAssignee = await this.usersRepository
        .createQueryBuilder('user')
        .where('user.id = :id', { id: previousAssigneeId })
        .select([
          'user.id',
          'user.name',
          'user.email'
        ])
        .getOne();
      
      if (previousAssignee) {
        const reassignmentNotification = await this.notificationsService.create({
          message: `Task "${task.title}" has been reassigned to another user`,
          type: NotificationType.TASK_ASSIGNED,
          userId: previousAssigneeId,
        });

        await this.notificationsGateway.sendNotificationToUser(previousAssigneeId, reassignmentNotification);
        await this.notificationsGateway.sendUnreadCountUpdate(previousAssigneeId);
      }
    }

    const emailSubject = isReassignment ? 'Task Reassigned' : 'New Task Assignment';
    await this.emailService.sendTaskAssignedEmail(assignee.email, assignee.name, task.title);

    try {
      const isConnected = await this.googleCalendarService.isUserConnected(assignee.id);
      if (isConnected) {
        await this.googleCalendarService.createTaskEvent(updatedTask, assignee, assignee);
        this.logger.log(`Created Google Calendar event for assignee ${assignee.id}`);
      } else {
        this.logger.log(`Assignee ${assignee.id} doesn't have Google Calendar connected - skipping calendar event`);
      }
    } catch (error) {
      this.logger.warn(`Failed to create Google Calendar event for assignee ${assignee.id}`, error.message);
    }

    return updatedTask;
  }
}
