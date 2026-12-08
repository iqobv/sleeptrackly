'use client';

import { CDNImage } from '@/components/UI';
import { PAGES } from '@/config/pages.config';
import { env } from '@/env';
import { Button, pxToRem } from '@shared/ui';
import Link from 'next/link';
import styles from './ProductCard.module.scss';
import { BaseProductCard, ProductCardProps } from './ProductCard.types';

export const ProductCard = <T extends BaseProductCard>({
	product,
	children,
	showActions,
	maxWidth,
}: ProductCardProps<T>) => {
	const translation =
		product.type === 'BUNDLE'
			? product.bundle?.translations.find((t) => t.language === 'en')?.name
			: product.item?.translations.find((t) => t.language === 'en')?.name;

	const style = {
		...(maxWidth ? { '--max-width': pxToRem(maxWidth) } : {}),
	} as React.CSSProperties;

	return (
		<div className={styles.card} style={style}>
			<div className={styles.media}>
				{product.item?.isAnimated ? (
					<video
						src={`${env.NEXT_PUBLIC_CDN_URL}/${product.item.mediaUrl}`}
						loop
						autoPlay
						muted
						width={200}
						height={200}
					/>
				) : (
					<CDNImage
						path={product.item?.mediaUrl || product.bundle?.mediaUrl || ''}
						alt={translation || 'No translation'}
						width={200}
						height={200}
					/>
				)}
			</div>
			<div>
				<h3>{translation || 'No translation'}</h3>
				<p>Type: {product.type}</p>
				{product.type === 'ITEM' && <p>Item Type: {product.item?.type}</p>}
			</div>
			<div className={styles.actions}>
				{children ? (
					children(product)
				) : (
					<>
						{showActions && (
							<Button variant="contained" color="secondary" fullWidth asChild>
								<Link href={PAGES.PRODUCT(product.id)} prefetch={false}>
									View
								</Link>
							</Button>
						)}
					</>
				)}
			</div>
		</div>
	);
};
