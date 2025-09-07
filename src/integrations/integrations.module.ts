import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GoogleCalendarService } from './google-calendar.service';
import { IntegrationsController } from './integrations.controller';
import { GoogleToken } from './entities/google-token.entity';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([GoogleToken]),
  ],
  providers: [GoogleCalendarService],
  controllers: [IntegrationsController],
  exports: [GoogleCalendarService],
})
export class IntegrationsModule {}
