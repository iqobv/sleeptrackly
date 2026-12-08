import { redisEnvSchema } from '@config/schemas/redis.schema';
import { EnvService } from '@infra/env/env.service';
import {
	Injectable,
	Logger,
	OnModuleDestroy,
	OnModuleInit,
} from '@nestjs/common';
import { createClient } from 'redis';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
	private readonly logger = new Logger(RedisService.name);
	private readonly client: ReturnType<typeof createClient>;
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

		this.client.on('error', (err) => {
			this.logger.error(`Redis Client Error: ${err.message}`, err.stack);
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

	public async setBatch(
		keyValuePairs: Record<string, string>,
		expireInSeconds?: number,
	): Promise<void> {
		const entries = Object.entries(keyValuePairs);
		if (entries.length === 0) return;

		if (expireInSeconds) {
			const pipeline = this.client.multi();

			for (const [key, value] of entries) {
				pipeline.set(`${this.prefix}${key}`, value, { EX: expireInSeconds });
			}

			await pipeline.exec();
		} else {
			const prefixed: Record<string, string> = {};

			for (const [key, value] of entries) {
				prefixed[`${this.prefix}${key}`] = value;
			}

			await this.client.mSet(prefixed);
		}
	}

	public async setIfNotExists(
		key: string,
		value: string,
		expireInSeconds: number,
	): Promise<boolean> {
		const result = await this.client.set(`${this.prefix}${key}`, value, {
			EX: expireInSeconds,
			NX: true,
		});

		return result === 'OK';
	}

	public async get(key: string): Promise<string | null> {
		return await this.client.get(`${this.prefix}${key}`);
	}

	public async getBatch(
		keys: string[],
	): Promise<Record<string, string | null>> {
		if (keys.length === 0) return {};

		const prefixedKeys = keys.map((key) => `${this.prefix}${key}`);
		const values = await this.client.mGet(prefixedKeys);

		return keys.reduce(
			(acc, key, index) => {
				acc[key] = values[index];
				return acc;
			},
			{} as Record<string, string | null>,
		);
	}

	public async del(key: string): Promise<number> {
		return await this.client.del(`${this.prefix}${key}`);
	}

	public async delBatch(keys: string[]): Promise<number> {
		if (keys.length === 0) return 0;

		const prefixedKeys = keys.map((key) => `${this.prefix}${key}`);
		return await this.client.del(prefixedKeys);
	}

	public async existsAny(keys: string[]): Promise<boolean> {
		if (keys.length === 0) return false;

		const prefixedKeys = keys.map((key) => `${this.prefix}${key}`);
		const count = await this.client.exists(prefixedKeys);
		return count > 0;
	}
}
