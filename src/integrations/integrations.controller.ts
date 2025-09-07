import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GetUser } from '../common/decorators/get-user.decorator';
import { User } from '../users/entities/user.entity';
import { GoogleCalendarService } from './google-calendar.service';

@ApiTags('integrations')
@Controller('integrations')
export class IntegrationsController {
  constructor(
    private readonly googleCalendarService: GoogleCalendarService,
  ) {}

  @Get('health')
  @ApiOperation({ summary: 'Check integrations health status' })
  @ApiResponse({ status: 200, description: 'Integration status retrieved' })
  async checkIntegrationsHealth() {
    return {
      googleCalendar: {
        configured: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET,
        clientId: !!process.env.GOOGLE_CLIENT_ID,
        clientSecret: !!process.env.GOOGLE_CLIENT_SECRET,
      },
    };
  }

  @Get('google-calendar/auth-url')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Google Calendar authorization URL (Any authenticated user)' })
  @ApiResponse({ status: 200, description: 'Authorization URL generated' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getGoogleAuthUrl() {
    try {
      const authUrl = await this.googleCalendarService.getAuthUrl();
      return { 
        success: true, 
        authUrl,
        instructions: 'Visit the authUrl, complete authorization, then use the received code with the /auth endpoint to complete setup.'
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  @Get('google-calendar/callback')
  @ApiOperation({ summary: 'Google Calendar OAuth callback' })
  @ApiResponse({ status: 200, description: 'Authorization successful' })
  @ApiResponse({ status: 400, description: 'Invalid authorization code' })
  async handleGoogleCallback(
    @Query('code') code: string,
    @Query('state') state?: string,
  ) {
    try {
      if (!code) {
        return { 
          success: false, 
          error: 'Authorization code not received' 
        };
      }

      const authId = await this.googleCalendarService.storeAuthCode(code);
      
      return { 
        success: true, 
        message: 'Authorization code received and stored securely.',
        authId: authId,
        nextStep: 'Use POST /integrations/google-calendar/auth with this authId to complete setup.'
      };
    } catch (error) {
      return { 
        success: false, 
        error: error.message 
      };
    }
  }

  @Post('google-calendar/auth')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Complete Google Calendar authorization (Any authenticated user)' })
  @ApiResponse({ status: 200, description: 'Tokens received successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async completeGoogleAuth(
    @Body('authId') authId: string,
    @GetUser() user: User,
  ) {
    try {
      await this.googleCalendarService.completeAuthWithCode(authId, user.id);
      return { 
        success: true, 
        message: 'Google Calendar integration completed successfully!',
        status: 'Tokens have been stored securely and Google Calendar integration is now active.'
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  @Get('google-calendar/events')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get Google Calendar events for authenticated user' })
  @ApiResponse({ status: 200, description: 'Events retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCalendarEvents(
    @GetUser() user: User,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    try {
      const start = startDate ? new Date(startDate) : undefined;
      const end = endDate ? new Date(endDate) : undefined;
      const events = await this.googleCalendarService.getTaskEvents(user, start, end);
      return { success: true, events };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  @Get('google-calendar/status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Check Google Calendar connection status for authenticated user' })
  @ApiResponse({ status: 200, description: 'Connection status retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getConnectionStatus(@GetUser() user: User) {
    try {
      const isConnected = await this.googleCalendarService.isUserConnected(user.id);
      return { 
        success: true, 
        connected: isConnected,
        message: isConnected 
          ? 'Google Calendar is connected' 
          : 'Google Calendar is not connected. Use /auth-url to connect.'
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  @Delete('google-calendar/disconnect')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disconnect Google Calendar for authenticated user' })
  @ApiResponse({ status: 200, description: 'Disconnected successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async disconnectGoogleCalendar(@GetUser() user: User) {
    try {
      await this.googleCalendarService.disconnectGoogleCalendar(user.id);
      return { 
        success: true, 
        message: 'Google Calendar disconnected successfully' 
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  @Delete('google-calendar/events/:eventId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete Google Calendar event for authenticated user' })
  @ApiResponse({ status: 200, description: 'Event deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async deleteCalendarEvent(
    @Param('eventId') eventId: string,
    @GetUser() user: User,
  ) {
    try {
      await this.googleCalendarService.deleteTaskEvent(eventId, user);
      return { success: true, message: 'Event deleted successfully' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
}
