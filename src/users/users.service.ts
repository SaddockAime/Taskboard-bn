import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangeUserRoleDto } from './dto/change-user-role.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.usersRepository.create(createUserDto);
    return this.usersRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return this.usersRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.name', 
        'user.email',
        'user.role'
      ])
      .leftJoin('user.tasks', 'tasks')
      .leftJoin('user.assignedTasks', 'assignedTasks')
      .addSelect([
        'tasks.title',
        'tasks.description',
        'tasks.priority',
        'tasks.status',
        'tasks.dueDate'
      ])
      .addSelect([
        'assignedTasks.title',
        'assignedTasks.description',
        'assignedTasks.priority',
        'assignedTasks.status',
        'assignedTasks.dueDate'
      ])
      .getMany();
  }

  async findOne(id: string): Promise<User> {
    const user = await this.usersRepository
      .createQueryBuilder('user')
      .select([
        'user.id',
        'user.name',
        'user.email', 
        'user.role'
      ])
      .leftJoin('user.tasks', 'tasks')
      .leftJoin('user.assignedTasks', 'assignedTasks')
      .addSelect([
        'tasks.title',
        'tasks.description',
        'tasks.priority',
        'tasks.status',
        'tasks.dueDate'
      ])
      .addSelect([
        'assignedTasks.title',
        'assignedTasks.description',
        'assignedTasks.priority',
        'assignedTasks.status',
        'assignedTasks.dueDate'
      ])
      .where('user.id = :id', { id })
      .getOne();
      
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async updateProfile(id: string, updateUserDto: UpdateUserDto): Promise<User> {
    const user = await this.findOne(id);

    // Check if email is being updated and if it's already taken
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingUser = await this.findByEmail(updateUserDto.email);
      if (existingUser) {
        throw new ConflictException('Email is already taken');
      }
    }

    Object.assign(user, updateUserDto);
    const updatedUser = await this.usersRepository.save(user);

    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      tasks: updatedUser.tasks,
    } as User;
  }

  async remove(id: string): Promise<void> {
    const result = await this.usersRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }
  }

  async changeUserRole(id: string, changeUserRoleDto: ChangeUserRoleDto): Promise<User> {
    const user = await this.findOne(id);
    
    user.role = changeUserRoleDto.role;
    const updatedUser = await this.usersRepository.save(user);

    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      tasks: updatedUser.tasks,
    } as User;
  }
}
