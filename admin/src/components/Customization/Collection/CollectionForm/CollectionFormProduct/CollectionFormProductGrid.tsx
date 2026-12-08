'use client';

import { ProductCard } from '@/components/Customization/ProductCard/ProductCard';
import { FullProduct } from '@shared/types';
import { Button, Grid } from '@shared/ui';
import styles from './CollectionFormProduct.module.scss';

interface CollectionFormProductGridProps {
	products: FullProduct[];
	selectedProducts: FullProduct[];
	onToggleProduct: (product: FullProduct) => void;
}

export const CollectionFormProductGrid = ({
	products,
	selectedProducts,
	onToggleProduct,
}: CollectionFormProductGridProps) => {
	return (
		<Grid className={styles.grid}>
			{products.map((product) => {
				const isSelected = selectedProducts.some((p) => p.id === product.id);

				return (
					<ProductCard key={product.id} product={product}>
						{(product) => (
							<Button
								variant="contained"
								color={isSelected ? 'secondary' : 'primary'}
								onClick={() => onToggleProduct(product)}
								fullWidth
							>
								{isSelected ? 'Deselect' : 'Select'}
							</Button>
						)}
					</ProductCard>
				);
			})}
		</Grid>
	);
};
