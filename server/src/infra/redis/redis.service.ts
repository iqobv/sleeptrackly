import { redisEnvSchema } from '@config/schemas/redis.schema';
import { EnvService } from '@infra/env/env.service';
import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
	private readonly client: RedisClientType;
	private readonly prefix: string = 'app:';

	constructor(private readonly envService: EnvService) {
		const redisConfig = envService.getGroup(redisEnvSchema);

		this.client = createClient({
			socket: {
				host: redisConfig.REDIS_HOST,
				port: redisConfig.REDIS_PORT,
			},
			password: redisConfig.REDIS_PASSWORD,
		});
	}

	public async onModuleInit() {
		await this.client.connect();
	}

	public async onModuleDestroy() {
		await this.client.quit();
	}

	public async set(
		key: string,
		value: string,
		expireInSeconds?: number,
	): Promise<void> {
		const prefixedKey = `${this.prefix}${key}`;
		if (expireInSeconds) {
			await this.client.set(prefixedKey, value, { EX: expireInSeconds });
		} else {
			await this.client.set(prefixedKey, value);
		}
	}

	public async get(key: string): Promise<string | null> {
		return await this.client.get(`${this.prefix}${key}`);
	}

	public async del(key: string): Promise<number> {
		return await this.client.del(`${this.prefix}${key}`);
	}
}
