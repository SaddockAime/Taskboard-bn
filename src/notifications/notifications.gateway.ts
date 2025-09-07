import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from './notifications.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class NotificationsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private userSockets = new Map<string, string>(); // userId -> socketId

  constructor(private notificationsService: NotificationsService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
    // Remove user from userSockets map
    for (const [userId, socketId] of this.userSockets.entries()) {
      if (socketId === client.id) {
        this.userSockets.delete(userId);
        break;
      }
    }
  }

  @SubscribeMessage('join')
  handleJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string }
  ) {
    this.userSockets.set(data.userId, client.id);
    client.join(`user_${data.userId}`);
    console.log(`User ${data.userId} joined with socket ${client.id}`);
  }

  @SubscribeMessage('getNotifications')
  async handleGetNotifications(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; page?: number; limit?: number }
  ) {
    const notifications = await this.notificationsService.findUserNotifications(
      data.userId,
      data.page || 1,
      data.limit || 10
    );
    client.emit('notifications', notifications);
  }

  @SubscribeMessage('markAsRead')
  async handleMarkAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { notificationId: string; userId: string }
  ) {
    await this.notificationsService.markAsRead(data.notificationId, data.userId);
    const unreadCount = await this.notificationsService.getUnreadCount(data.userId);
    client.emit('unreadCount', { count: unreadCount });
  }

  @SubscribeMessage('markAllAsRead')
  async handleMarkAllAsRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string }
  ) {
    await this.notificationsService.markAllAsRead(data.userId);
    client.emit('unreadCount', { count: 0 });
  }

  // Method to send notification to specific user
  async sendNotificationToUser(userId: string, notification: any) {
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('newNotification', notification);
    }
    // Also emit to room in case of multiple connections
    this.server.to(`user_${userId}`).emit('newNotification', notification);
  }

  // Method to send unread count update
  async sendUnreadCountUpdate(userId: string) {
    const unreadCount = await this.notificationsService.getUnreadCount(userId);
    const socketId = this.userSockets.get(userId);
    if (socketId) {
      this.server.to(socketId).emit('unreadCount', { count: unreadCount });
    }
    this.server.to(`user_${userId}`).emit('unreadCount', { count: unreadCount });
  }
}
