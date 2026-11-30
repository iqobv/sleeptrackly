'use client';

import clsx from 'clsx';
import { CSSProperties, useState } from 'react';
import { pxToRem } from '../../utils/fromPxToRem.util';
import { SkeletonLoader } from '../SkeletonLoader/SkeletonLoader';
import styles from './Avatar.module.scss';
import { AvatarProps } from './Avatar.types';

export const Avatar = ({
	src,
	size = 40,
	avatarClassName,
	containerClassName,
	priority = false,
	isVideo = false,
	alt = 'Avatar',
}: AvatarProps) => {
	const [loaded, setLoaded] = useState<boolean>(false);

	return (
		<div
			className={clsx(styles.avatar, containerClassName)}
			style={
				{
					'--size': pxToRem(size),
				} as CSSProperties
			}
		>
			{!loaded && (
				<SkeletonLoader
					containerClassName={styles.skeleton}
					circle
					width={size}
					height={size}
				/>
			)}

			{isVideo ? (
				<video
					src={src}
					loop
					autoPlay
					muted
					playsInline
					width={size}
					height={size}
					className={clsx(
						styles.image,
						!loaded && styles.hidden,
						avatarClassName,
					)}
					onLoadedData={() => setLoaded(true)}
					style={{ opacity: loaded ? 1 : 0 }}
				/>
			) : (
				<img
					src={src}
					alt={alt}
					width={size}
					height={size}
					loading={priority ? 'eager' : 'lazy'}
					fetchPriority={priority ? 'high' : 'auto'}
					className={clsx(
						styles.image,
						!loaded && styles.hidden,
						avatarClassName,
					)}
					onLoad={() => setLoaded(true)}
					style={{ opacity: loaded ? 1 : 0 }}
				/>
			)}
		</div>
	);
};
