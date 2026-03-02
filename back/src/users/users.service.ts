import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './schemas/user.schema';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ClickhouseService } from '../clickhouse/clickhouse.service';
import { RedisService } from '../redis/redis.service';
import { toClickhouseDate } from 'src/common/decorators/normalize-date-decorator';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private clickhouseService: ClickhouseService,
    private redisService: RedisService,
  ) {}

  async create(dto: CreateUserDto) {
    const existing = await this.userModel.findOne({ email: dto.email });
    if (existing) {
      throw new ConflictException('Пользователь с таким email уже существует');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.userModel.create({
      email: dto.email,
      name: dto.name,
      phone: dto.phone,
      passwordHash,
    });

    await this.syncToClickhouse(user);

    await this.redisService.delByPattern('analytics:users:*');

    return this.sanitize(user);
  }

  async findById(id: string) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('Пользователь не найден');
    return this.sanitize(user);
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { ...dto, updatedAt: new Date() },
      { new: true },
    );
    if (!user) throw new NotFoundException('Пользователь не найден');

    await this.syncToClickhouse(user);

    await this.redisService.delByPattern('analytics:users:*');

    return this.sanitize(user);
  }

  async deactivate(id: string) {
    const user = await this.userModel.findByIdAndUpdate(
      id,
      { isActive: false, updatedAt: new Date() },
      { new: true },
    );
    if (!user) throw new NotFoundException('Пользователь не найден');

    await this.syncToClickhouse(user);
    await this.redisService.delByPattern('analytics:users:*');

    return this.sanitize(user);
  }

  private async syncToClickhouse(user: UserDocument) {
    try {
      await this.clickhouseService.insert('users', [
        {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          isActive: user.isActive ? 1 : 0,
          createdAt: toClickhouseDate(user.createdAt),
          updatedAt: toClickhouseDate(user.updatedAt),
        },
      ]);
    } catch (err) {
      console.error('Failed to sync user to ClickHouse', err);
    }
  }

  private sanitize(user: UserDocument) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      isActive: user.isActive,
      createdAt: user.createdAt,
    };
  }
}
