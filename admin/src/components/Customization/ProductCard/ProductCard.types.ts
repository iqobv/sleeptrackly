import { FullProduct } from '@shared/types';

export type BaseProductCard = Pick<
	FullProduct,
	'id' | 'type' | 'bundle' | 'item' | 'itemType'
>;

export interface ProductCardProps<T extends BaseProductCard> {
	product: T;
	children?: (product: T) => React.ReactNode;
	showActions?: boolean;
	maxWidth?: number;
}
