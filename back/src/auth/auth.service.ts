import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../users/schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RedisService } from '../redis/redis.service';
import { ClickhouseService } from '../clickhouse/clickhouse.service';
import { toClickhouseDate } from 'src/common/decorators/normalize-date-decorator';

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
    private redisService: RedisService,
    private clickhouseService: ClickhouseService,
  ) {}

  async register(dto: RegisterDto) {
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

    await this.syncUserToClickhouse(user);

    const tokens = await this.generateTokens(user.id, user.email);

    await this.redisService.set(
      `refresh:${user.id}`,
      tokens.refreshToken,
      7 * 24 * 60 * 60,
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
      },
      tokens,
    };
  }

  async login(dto: LoginDto) {
    const user = await this.userModel
      .findOne({ email: dto.email })
      .select('+passwordHash');

    if (!user) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    const isPasswordValid = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    if (!user.isActive) {
      throw new UnauthorizedException('Аккаунт деактивирован');
    }

    const tokens = await this.generateTokens(user.id, user.email);

    await this.redisService.set(
      `refresh:${user.id}`,
      tokens.refreshToken,
      7 * 24 * 60 * 60,
    );

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
      },
      tokens,
    };
  }

  async refresh(userId: string, refreshToken: string) {
    const stored = await this.redisService.get<string>(`refresh:${userId}`);
    if (!stored || stored !== refreshToken) {
      throw new UnauthorizedException('Невалидный refresh токен');
    }

    const user = await this.userModel.findById(userId);
    if (!user) throw new UnauthorizedException('Пользователь не найден');

    const tokens = await this.generateTokens(user.id, user.email);

    await this.redisService.set(
      `refresh:${user.id}`,
      tokens.refreshToken,
      7 * 24 * 60 * 60,
    );

    return tokens;
  }

  async logout(userId: string) {
    // Удаляем refresh токен из Redis
    await this.redisService.del(`refresh:${userId}`);
  }

  async generateTokens(userId: string, email: string) {
    const payload = { sub: userId, email };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_ACCESS_SECRET,
        expiresIn: '15m',
      }),
      this.jwtService.signAsync(payload, {
        secret: process.env.JWT_REFRESH_SECRET,
        expiresIn: '7d',
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private async syncUserToClickhouse(user: UserDocument) {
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
}
